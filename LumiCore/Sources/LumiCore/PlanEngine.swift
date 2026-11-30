import Foundation

// MARK: - Output

public struct LevelDecision: Sendable, Equatable, Codable {
    public var level: Level
    /// What her check-in alone said, before the cycle nudge or the hard-day rule.
    public var checkInLevel: Level
    /// Set when the cycle phase moved the level by one step.
    public var cycleNudge: CyclePhase?
    /// True when yesterday was hard and today was capped at Steady.
    public var cappedAfterHardDay: Bool
}

public struct DayPlanResult: Sendable, Equatable, Codable {
    public var level: Level
    public var main: SessionPlan
    /// Other movement types she could swap to, best first.
    public var alternatives: [MovementType]
    /// Gentle walk-break target for today (0 on non-work days). Never more than 4.
    public var walkBreakTarget: Int
    /// Evening yoga styles that fit today, best first.
    public var yogaStyles: [YogaStyle]
    /// The one-line "why".
    public var reason: String
    public var levelDecision: LevelDecision
}

// MARK: - Engine

/// The transparent rules engine from SPEC.md, "How the daily plan is built".
/// Pure and deterministic: same context in, same plan out.
public enum PlanEngine {
    public static let weeklyWorkoutTarget = 4...5
    public static let weeklyStrengthTarget = 2
    public static let maxWalkNudges = 4
    public static let notTodayOffer = "How about a 10-minute walk or a little stretch instead? Either way is completely fine."

    /// Build today's plan.
    public static func makePlan(_ ctx: PlanContext) -> DayPlanResult {
        var decision = pickLevel(ctx)
        let ranked = rankMovements(ctx, level: decision.level)
        let mainType = ranked.first ?? .walk

        // No two hard days in a row: a Strong session after a hard day is capped at Steady.
        if ctx.yesterdayWasHard && decision.level == .strong && mainType != .bikram {
            decision.level = .steady
            decision.cappedAfterHardDay = true
        }

        let session = SessionBuilder.build(type: mainType, level: decision.level, ctx: ctx)
        return assemble(ctx: ctx, decision: decision, session: session,
                        alternatives: Array(ranked.dropFirst()))
    }

    /// "Swap": the next best movement type, keeping today's level.
    public static func swap(_ plan: DayPlanResult, ctx: PlanContext) -> DayPlanResult {
        var next = ctx
        next.excludedTypes.insert(plan.main.type)
        var alternatives = plan.alternatives.filter { !next.excludedTypes.contains($0) }
        if alternatives.isEmpty {
            // Everything has been swapped away once: start over, but never offer the same thing twice in a row.
            next.excludedTypes = [plan.main.type]
            alternatives = rankMovements(next, level: plan.level)
        }
        let type = alternatives.first ?? .walk
        let session = SessionBuilder.build(type: type, level: plan.level, ctx: next)
        return assemble(ctx: next, decision: plan.levelDecision.with(level: plan.level), session: session,
                        alternatives: Array(alternatives.dropFirst()))
    }

    /// "Make it gentler": same movement one level down; at Gentle, a short sunshine walk.
    public static func gentler(_ plan: DayPlanResult, ctx: PlanContext) -> DayPlanResult {
        if plan.level == .gentle {
            let session = SessionBuilder.shortWalk(minutes: plan.main.type == .walk ? 10 : 15)
            return assemble(ctx: ctx, decision: plan.levelDecision.with(level: .gentle), session: session,
                            alternatives: [.swim].filter { $0 != plan.main.type })
        }
        let level = plan.level.gentler
        // A gentler Bikram day is still Bikram (she booked it), so soften the rest of the day instead.
        let type = plan.main.type
        let session = SessionBuilder.build(type: type, level: level, ctx: ctx)
        return assemble(ctx: ctx, decision: plan.levelDecision.with(level: level), session: session,
                        alternatives: plan.alternatives)
    }

    // MARK: Step 2 – level

    public static func pickLevel(_ ctx: PlanContext) -> LevelDecision {
        let c = ctx.checkIn
        var level: Level
        var hardTrigger = false   // a check-in signal the cycle nudge must not override

        let shortSleep = (c.sleepHours ?? 8) < 6
        if c.energy <= 2 || c.sleep == .tired || shortSleep {
            level = .gentle
            hardTrigger = true
        } else if c.energy >= 4 && c.sleep == .rested {
            level = .strong
        } else {
            level = .steady
        }

        if c.body.contains(.cramps) || c.body.contains(.achyBack) {
            level = .gentle
            hardTrigger = true
        }
        // Sore legs keeps the level; the movement choice handles the focus.

        let checkInLevel = level
        var nudge: CyclePhase?
        if ctx.cycleSyncEnabled, !hardTrigger, let phase = c.cyclePhase {
            switch phase {
            case .earlyPeriod, .lateLuteal:
                if level > .gentle { level = level.gentler; nudge = phase }
            case .follicular, .ovulation:
                // Good weeks for strength: lift Steady to Strong only when energy is decent and she isn't tired.
                if level == .steady && c.energy >= 3 && c.sleep != .tired {
                    level = .strong
                    nudge = phase
                }
            case .earlyLuteal:
                break
            }
        }
        return LevelDecision(level: level, checkInLevel: checkInLevel, cycleNudge: nudge, cappedAfterHardDay: false)
    }

    // MARK: Step 3 – main movement

    /// All movement types she could do today, best first. Bikram is first (and only) when booked.
    public static func rankMovements(_ ctx: PlanContext, level: Level) -> [MovementType] {
        if ctx.bikramBookedToday && !ctx.excludedTypes.contains(.bikram) {
            return [.bikram, .walk, .swim]
        }

        let c = ctx.checkIn
        let phase = ctx.cycleSyncEnabled ? c.cyclePhase : nil
        let restDay = ctx.workoutsThisWeek >= weeklyWorkoutTarget.upperBound
        let targetMet = ctx.workoutsThisWeek >= weeklyWorkoutTarget.lowerBound
        let soreLegs = c.body.contains(.soreLegs)

        var candidates: [MovementType] = [.strength, .cardio, .swim, .walk]
        candidates.removeAll { ctx.excludedTypes.contains($0) }
        candidates.removeAll { ctx.wouldBeThirdInARow($0) }
        if c.time == .fifteen { candidates.removeAll { $0 == .strength || $0 == .cardio } }
        if candidates.isEmpty { candidates = [.walk] }   // every day has a yes

        func score(_ t: MovementType) -> Int {
            var s = 0
            switch t {
            case .strength:
                s = 3
                if ctx.strengthThisWeek >= weeklyStrengthTarget { s -= 2 }
                if ctx.didYesterday(.strength) { s -= 3 }
                if level == .gentle { s -= 3 }
                if phase == .follicular || phase == .ovulation { s += 1 }
                if phase == .lateLuteal { s -= 1 }
                if c.body.contains(.feelingStrong) { s += 1 }
            case .cardio:
                s = 2
                if level == .gentle { s -= 2 }
                if c.body.contains(.cramps) || c.body.contains(.bloated) { s -= 1 }
            case .swim:
                s = 2
                if soreLegs { s += 2 }
                if level == .gentle { s += 1 }
                if phase == .lateLuteal || phase == .earlyPeriod { s += 1 }
                if c.body.contains(.achyBack) || c.body.contains(.achyKnees) { s += 1 }
            case .walk:
                s = 1
                if level == .gentle { s += 3 }
                if targetMet { s += 1 }
                if c.time == .fifteen { s += 2 }
                if phase == .lateLuteal { s += 1 }
                if c.body.contains(.tightHips) { s += 1 }
            case .bikram:
                s = 0
            }
            // Rest from workouts: walk (or easy swim) is the default.
            if restDay && t.countsAsWorkout && t != .swim { s -= 4 }
            if restDay && t == .walk { s += 4 }
            return s
        }

        let order: [MovementType] = [.strength, .cardio, .swim, .walk]
        return candidates.sorted { a, b in
            let sa = score(a), sb = score(b)
            if sa != sb { return sa > sb }
            // Ties: learned preferences, then a fixed order so results are stable.
            let pa = ctx.preferences[a] ?? 0, pb = ctx.preferences[b] ?? 0
            if pa != pb { return pa > pb }
            return order.firstIndex(of: a)! < order.firstIndex(of: b)!
        }
    }

    // MARK: Yoga, walk breaks, reason

    public static func yogaStyles(ctx: PlanContext, level: Level, main: MovementType) -> [YogaStyle] {
        let c = ctx.checkIn
        var styles: [YogaStyle] = []
        func add(_ s: YogaStyle) { if !styles.contains(s) { styles.append(s) } }

        if main == .bikram { add(.restorative); add(.yin) }
        if c.body.contains(.achyBack) { add(.backCare) }
        if c.body.contains(.tightHips) { add(.hips) }
        let phase = ctx.cycleSyncEnabled ? c.cyclePhase : nil
        if phase == .lateLuteal || phase == .earlyPeriod || c.body.contains(.cramps) { add(.restorative) }
        if c.mood == .anxious || c.mood == .restless { add(.yin) }

        switch level {
        case .gentle: add(.yin); add(.restorative)
        case .steady: add(.flow); add(.hips)
        case .strong:
            if main == .strength { add(.hips); add(.yin) }   // undo the lifting
            add(.vinyasa); add(.flow)
        }
        return styles
    }

    public static func walkBreakTarget(ctx: PlanContext, main: MovementType) -> Int {
        guard ctx.isWorkday else { return 0 }
        if main == .bikram { return 2 }   // class plus a short walk is plenty
        return min(maxWalkNudges, 3)
    }

    static func assemble(ctx: PlanContext, decision: LevelDecision, session: SessionPlan,
                         alternatives: [MovementType]) -> DayPlanResult {
        let yoga = yogaStyles(ctx: ctx, level: decision.level, main: session.type)
        return DayPlanResult(
            level: decision.level,
            main: session,
            alternatives: alternatives,
            walkBreakTarget: walkBreakTarget(ctx: ctx, main: session.type),
            yogaStyles: yoga,
            reason: ReasonWriter.reason(ctx: ctx, decision: decision, main: session, yoga: yoga.first),
            levelDecision: decision
        )
    }
}

extension LevelDecision {
    func with(level: Level) -> LevelDecision {
        var copy = self
        copy.level = level
        return copy
    }
}
