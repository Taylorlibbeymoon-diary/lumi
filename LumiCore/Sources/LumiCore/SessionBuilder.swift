import Foundation

public struct SessionItem: Sendable, Equatable, Identifiable, Codable {
    public var id: String { exerciseID ?? name }
    public var exerciseID: String?
    public var name: String
    /// Human-friendly prescription, e.g. "3 × 8–12" or "6 × 1 min hard / 2 min easy".
    public var detail: String
    public var sets: Int
    public var repRange: ClosedRange<Int>?
    public var seconds: Int?
    public var restSeconds: Int
    public var cue: String

    public init(exerciseID: String? = nil, name: String, detail: String, sets: Int = 1,
                repRange: ClosedRange<Int>? = nil, seconds: Int? = nil, restSeconds: Int = 0, cue: String = "") {
        self.exerciseID = exerciseID
        self.name = name
        self.detail = detail
        self.sets = sets
        self.repRange = repRange
        self.seconds = seconds
        self.restSeconds = restSeconds
        self.cue = cue
    }
}

public struct SessionBlock: Sendable, Equatable, Identifiable, Codable {
    public var id: String { title }
    public var title: String
    public var items: [SessionItem]
}

public struct SessionPlan: Sendable, Equatable, Codable {
    public var type: MovementType
    public var level: Level
    public var title: String
    public var minutes: ClosedRange<Int>
    public var blocks: [SessionBlock]
    public var note: String?
    public var strengthTemplate: StrengthTemplate?

    public var allItems: [SessionItem] { blocks.flatMap(\.items) }
    public var exerciseIDs: [String] { allItems.compactMap(\.exerciseID) }
}

/// Step 4: turn a movement type and level into a concrete session from templates.
public enum SessionBuilder {

    public static func build(type: MovementType, level: Level, ctx: PlanContext) -> SessionPlan {
        switch type {
        case .strength: strength(level: level, ctx: ctx)
        case .cardio: cardio(level: level)
        case .swim: swim(level: level, time: ctx.checkIn.time)
        case .walk: walk(level: level, time: ctx.checkIn.time)
        case .bikram: bikram()
        }
    }

    // MARK: Joint filtering

    /// A move is allowed if it doesn't load any joint she flagged today, and loads protected joints
    /// at most 1 unless she marked the move as fine.
    public static func isAllowed(_ ex: ExerciseInfo, ctx: PlanContext) -> Bool {
        for joint in ctx.checkIn.flaggedJoints where ex.load[joint] > 0 { return false }
        for joint in ctx.protectedJoints where ex.load[joint] >= 2 {
            if !ctx.movesMarkedFine.contains(ex.id) { return false }
        }
        return true
    }

    /// The first allowed move from a preference-ordered list, walking gentler swaps if needed.
    static func pick(_ ids: [String], ctx: PlanContext, excluding used: Set<String>) -> ExerciseInfo? {
        for id in ids {
            var current = ExerciseLibrary.byID(id)
            var hops = 0
            while let ex = current, hops < 4 {
                if !used.contains(ex.id) && isAllowed(ex, ctx: ctx) { return ex }
                current = ex.gentlerSwapID.flatMap(ExerciseLibrary.byID)
                hops += 1
            }
        }
        return nil
    }

    // MARK: Strength

    /// Slots for full-body A and B, each a preference-ordered list of moves.
    static func slots(_ template: StrengthTemplate) -> [(group: MuscleGroup, ids: [String])] {
        switch template {
        case .a:
            [(.lowerBody, ["box-squat", "goblet-squat", "low-step-up", "glute-bridge"]),
             (.upperPull, ["chest-supported-row", "cable-row", "single-arm-cable-row"]),
             (.glutes, ["cable-kickback", "db-hip-thrust", "glute-bridge"]),
             (.upperPush, ["incline-db-press", "cable-chest-press", "floor-press"]),
             (.shoulders, ["face-pull", "reverse-fly", "lateral-raise"]),
             (.upperPull, ["straight-arm-pulldown", "db-curl"])]
        case .b:
            [(.glutes, ["db-hip-thrust", "cable-pull-through", "glute-bridge"]),
             (.upperPull, ["lat-pulldown-bar", "straight-arm-pulldown", "single-arm-cable-row"]),
             (.lowerBody, ["low-step-up", "box-squat", "glute-bridge"]),
             (.upperPush, ["floor-press", "incline-pushup", "cable-chest-press"]),
             (.shoulders, ["lateral-raise", "landmine-style-press", "face-pull"]),
             (.glutes, ["cable-abduction", "side-lying-leg-lift"])]
        }
    }

    /// Upper-body and core fill-ins when legs are sore.
    static let upperFillers = ["face-pull", "triceps-pushdown", "cable-curl", "reverse-fly", "straight-arm-pulldown", "db-curl"]
    static let coreFinishers = ["dead-bug", "pallof-press", "bird-dog", "side-plank-knees"]
    static let warmups = ["cat-cow", "hip-flexor-stretch", "band-pull-apart", "bird-dog"]
    static let cooldowns = ["figure-four", "supine-twist", "childs-pose", "thread-the-needle", "hip-flexor-stretch"]

    public static func strength(level: Level, ctx: PlanContext) -> SessionPlan {
        let template = ctx.lastStrengthTemplate?.other ?? .a
        let soreLegs = ctx.checkIn.body.contains(.soreLegs)
        let shortOnTime = ctx.checkIn.time.rawValue <= 30

        var moveCount: Int
        let sets: Int
        let reps: ClosedRange<Int>
        switch level {
        case .strong: moveCount = 5; sets = 3; reps = 8...12
        case .steady: moveCount = 4; sets = 3; reps = 10...12
        case .gentle: moveCount = 4; sets = 2; reps = 10...12
        }
        if shortOnTime { moveCount = min(moveCount, 4) }
        let rest = level == .gentle ? 75 : 60

        var used = Set<String>()
        var main: [SessionItem] = []
        var fillers = upperFillers[...]
        for slot in slots(template) where main.count < moveCount {
            var ex: ExerciseInfo?
            if soreLegs && slot.group.isLowerBody {
                while ex == nil, let next = fillers.popFirst() { ex = pick([next], ctx: ctx, excluding: used) }
            } else {
                ex = pick(slot.ids, ctx: ctx, excluding: used)
            }
            guard let ex else { continue }
            used.insert(ex.id)
            // Steady: 3 sets on the first two moves, 2 after ("2–3 sets").
            let s = (level == .steady && main.count >= 2) ? 2 : sets
            main.append(item(ex, sets: s, reps: reps, rest: rest))
        }

        var blocks: [SessionBlock] = []
        let warmCount = level == .gentle ? 3 : 2
        blocks.append(SessionBlock(title: "Warm-up", items: mobility(warmups, count: warmCount, ctx: ctx, used: &used)))
        blocks.append(SessionBlock(title: "Main moves", items: main))
        if level != .gentle, let core = pick(coreFinishers, ctx: ctx, excluding: used) {
            used.insert(core.id)
            blocks.append(SessionBlock(title: "Core finisher",
                                       items: [item(core, sets: 2, reps: 8...10, rest: 30)]))
        }
        let coolCount = level == .gentle ? 3 : (shortOnTime ? 1 : 2)
        blocks.append(SessionBlock(title: "Cool-down", items: mobility(cooldowns, count: coolCount, ctx: ctx, used: &used)))

        let minutes: ClosedRange<Int> = switch level {
        case .strong: shortOnTime ? 30...35 : 40...45
        case .steady: 30...40
        case .gentle: 30...35
        }
        return SessionPlan(
            type: .strength, level: level,
            title: soreLegs ? "\(template.label) · upper-body focus" : template.label,
            minutes: minutes, blocks: blocks,
            note: level == .gentle ? "Lighter weights today. Leave plenty in the tank." : nil,
            strengthTemplate: template)
    }

    static func item(_ ex: ExerciseInfo, sets: Int, reps: ClosedRange<Int>, rest: Int) -> SessionItem {
        let side = ex.isUnilateral ? " each side" : ""
        return SessionItem(exerciseID: ex.id, name: ex.name,
                           detail: "\(sets) × \(reps.lowerBound)–\(reps.upperBound)\(side)",
                           sets: sets, repRange: reps, restSeconds: rest, cue: ex.cues)
    }

    static func mobility(_ ids: [String], count: Int, ctx: PlanContext, used: inout Set<String>) -> [SessionItem] {
        var out: [SessionItem] = []
        for id in ids where out.count < count {
            guard let ex = ExerciseLibrary.byID(id), !used.contains(id), isAllowed(ex, ctx: ctx) else { continue }
            used.insert(id)
            out.append(SessionItem(exerciseID: ex.id, name: ex.name, detail: "45 sec", seconds: 45, cue: ex.cues))
        }
        return out
    }

    // MARK: Cardio, swim, walk, Bikram

    public static func cardio(level: Level) -> SessionPlan {
        switch level {
        case .strong:
            return SessionPlan(type: .cardio, level: level, title: "Interval cardio", minutes: 30...30, blocks: [
                SessionBlock(title: "Warm-up", items: [.init(name: "Easy pace", detail: "5 min", seconds: 300)]),
                SessionBlock(title: "Intervals", items: [.init(name: "1 min hard / 2 min easy", detail: "6 rounds",
                                                               sets: 6, seconds: 180,
                                                               cue: "Hard means breathy, not all-out.")]),
                SessionBlock(title: "Cool-down", items: [.init(name: "Easy pace", detail: "7 min", seconds: 420)]),
            ], note: "Treadmill, bike or elliptical: your pick.")
        case .steady:
            return SessionPlan(type: .cardio, level: level, title: "Steady cardio", minutes: 30...30, blocks: [
                SessionBlock(title: "Steady", items: [.init(name: "Conversational pace", detail: "30 min", seconds: 1800,
                                                            cue: "You could chat the whole time.")]),
            ], note: "Treadmill, bike or elliptical: your pick.")
        case .gentle:
            return SessionPlan(type: .cardio, level: level, title: "Easy cardio", minutes: 20...20, blocks: [
                SessionBlock(title: "Easy", items: [.init(name: "Easy pace or incline walk", detail: "20 min", seconds: 1200)]),
            ], note: "An incline walk on the treadmill counts beautifully.")
        }
    }

    public static func swim(level: Level, time: TimeAvailable) -> SessionPlan {
        switch level {
        case .strong:
            return SessionPlan(type: .swim, level: level, title: "Lap sets", minutes: 35...40, blocks: [
                SessionBlock(title: "Warm-up", items: [.init(name: "Easy laps", detail: "4 laps")]),
                SessionBlock(title: "Main set", items: [.init(name: "2 laps strong, 20 sec rest", detail: "6 rounds",
                                                              sets: 6, restSeconds: 20)]),
                SessionBlock(title: "Cool-down", items: [.init(name: "Easy backstroke", detail: "2 laps")]),
            ])
        case .steady:
            return SessionPlan(type: .swim, level: level, title: "Steady laps", minutes: 30...30, blocks: [
                SessionBlock(title: "Swim", items: [.init(name: "Steady laps, any stroke", detail: "30 min", seconds: 1800)]),
            ])
        case .gentle:
            return SessionPlan(type: .swim, level: level, title: "Easy swim", minutes: 15...20, blocks: [
                SessionBlock(title: "Swim", items: [.init(name: "Easy laps and floating", detail: "15–20 min", seconds: 1080,
                                                          cue: "Float whenever you like.")]),
            ])
        }
    }

    public static func walk(level: Level, time: TimeAvailable) -> SessionPlan {
        if time == .fifteen { return shortWalk(minutes: 15) }
        switch level {
        case .strong:
            return SessionPlan(type: .walk, level: level, title: "Brisk outdoor walk", minutes: 40...45, blocks: [
                SessionBlock(title: "Walk", items: [.init(name: "Brisk walk outside", detail: "40–45 min", seconds: 2520)]),
            ])
        case .steady:
            return SessionPlan(type: .walk, level: level, title: "Outdoor walk", minutes: 30...30, blocks: [
                SessionBlock(title: "Walk", items: [.init(name: "Walk outside", detail: "30 min", seconds: 1800)]),
            ])
        case .gentle:
            return shortWalk(minutes: 20)
        }
    }

    public static func shortWalk(minutes: Int) -> SessionPlan {
        SessionPlan(type: .walk, level: .gentle, title: "Sunshine walk", minutes: max(10, minutes - 10)...minutes, blocks: [
            SessionBlock(title: "Walk", items: [.init(name: "Easy walk outside", detail: "\(minutes) min",
                                                      seconds: minutes * 60, cue: "Look up, breathe, enjoy the light.")]),
        ])
    }

    public static func bikram() -> SessionPlan {
        SessionPlan(type: .bikram, level: .strong, title: "Bikram class", minutes: 90...90, blocks: [
            SessionBlock(title: "Class", items: [.init(name: "Bikram class", detail: "90 min", cue: "Hydrate before and after.")]),
            SessionBlock(title: "Later", items: [.init(name: "Short walk outside", detail: "10–15 min", seconds: 600)]),
        ])
    }
}
