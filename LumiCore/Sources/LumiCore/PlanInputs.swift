import Foundation

/// Today's check-in as the engine sees it (Step 1 inputs).
public struct CheckInSnapshot: Sendable, Equatable {
    public var energy: Int            // 1–5
    public var mood: Mood?
    public var sleep: SleepFeel
    public var body: Set<BodyTag>
    public var time: TimeAvailable
    /// From Apple Health when available.
    public var sleepHours: Double?
    /// 1 = first day of period. From Apple Health or her own log.
    public var cycleDay: Int?
    public var cycleLength: Int

    public init(energy: Int, mood: Mood? = nil, sleep: SleepFeel = .okay, body: Set<BodyTag> = [],
                time: TimeAvailable = .fortyFive, sleepHours: Double? = nil,
                cycleDay: Int? = nil, cycleLength: Int = 28) {
        self.energy = min(5, max(1, energy))
        self.mood = mood
        self.sleep = sleep
        self.body = body
        self.time = time
        self.sleepHours = sleepHours
        self.cycleDay = cycleDay
        self.cycleLength = cycleLength
    }

    public var cyclePhase: CyclePhase? {
        cycleDay.flatMap { CyclePhase.from(cycleDay: $0, cycleLength: cycleLength) }
    }

    /// Joints she flagged as achy today. These get zero load.
    public var flaggedJoints: Set<Joint> { Set(body.compactMap(\.flaggedJoint)) }
}

/// One movement she actually did on a past day.
public struct DoneMovement: Sendable, Equatable {
    public var date: Date
    public var type: MovementType
    public var level: Level
    public var strengthTemplate: StrengthTemplate?

    public init(date: Date, type: MovementType, level: Level, strengthTemplate: StrengthTemplate? = nil) {
        self.date = date
        self.type = type
        self.level = level
        self.strengthTemplate = strengthTemplate
    }

    /// Bikram and Strong-level sessions count as hard.
    public var isHard: Bool { type == .bikram || (level == .strong && type != .walk) }
}

public enum StrengthTemplate: String, Codable, Sendable {
    case a, b

    public var other: StrengthTemplate { self == .a ? .b : .a }
    public var label: String { "Full body \(rawValue.uppercased())" }
}

/// Everything the engine needs to build one day's plan.
public struct PlanContext: Sendable {
    public var date: Date
    public var calendar: Calendar
    public var checkIn: CheckInSnapshot
    /// What she did in roughly the last 7–10 days (any order).
    public var history: [DoneMovement]
    public var bikramBookedToday: Bool
    public var isWorkday: Bool
    public var cycleSyncEnabled: Bool
    /// Joints to protect by default (prefer 0–1 load). Seeded with all three.
    public var protectedJoints: Set<Joint>
    /// Moves she marked as fine even though they load a protected joint at 2.
    public var movesMarkedFine: Set<String>
    /// Learned preference per movement type for today's situation. Only breaks ties.
    public var preferences: [MovementType: Double]
    /// Types she has swapped away from today.
    public var excludedTypes: Set<MovementType>

    public init(date: Date, calendar: Calendar = .lumi, checkIn: CheckInSnapshot,
                history: [DoneMovement] = [], bikramBookedToday: Bool = false, isWorkday: Bool = true,
                cycleSyncEnabled: Bool = true, protectedJoints: Set<Joint> = Set(Joint.allCases),
                movesMarkedFine: Set<String> = [], preferences: [MovementType: Double] = [:],
                excludedTypes: Set<MovementType> = []) {
        self.date = date
        self.calendar = calendar
        self.checkIn = checkIn
        self.history = history
        self.bikramBookedToday = bikramBookedToday
        self.isWorkday = isWorkday
        self.cycleSyncEnabled = cycleSyncEnabled
        self.protectedJoints = protectedJoints
        self.movesMarkedFine = movesMarkedFine
        self.preferences = preferences
        self.excludedTypes = excludedTypes
    }

    // MARK: Derived facts about the week

    func movements(daysAgo: Int) -> [DoneMovement] {
        guard let day = calendar.date(byAdding: .day, value: -daysAgo, to: date) else { return [] }
        return history.filter { calendar.isDate($0.date, inSameDayAs: day) }
    }

    var yesterdayWasHard: Bool { movements(daysAgo: 1).contains(where: \.isHard) }

    /// Movements in the current week (Monday start) before today.
    var thisWeek: [DoneMovement] {
        guard let week = calendar.dateInterval(of: .weekOfYear, for: date) else { return [] }
        let startOfToday = calendar.startOfDay(for: date)
        return history.filter { $0.date >= week.start && $0.date < startOfToday }
    }

    /// Workouts this week, counted at most once per day.
    var workoutsThisWeek: Int {
        Set(thisWeek.filter { $0.type.countsAsWorkout }.map { calendar.startOfDay(for: $0.date) }).count
    }

    var strengthThisWeek: Int { thisWeek.filter { $0.type == .strength }.count }

    var lastStrengthTemplate: StrengthTemplate? {
        history.filter { $0.type == .strength }.max(by: { $0.date < $1.date })?.strengthTemplate
    }

    /// True if `type` was done on each of the last two days (so today would make three in a row).
    func wouldBeThirdInARow(_ type: MovementType) -> Bool {
        movements(daysAgo: 1).contains { $0.type == type } && movements(daysAgo: 2).contains { $0.type == type }
    }

    func didYesterday(_ type: MovementType) -> Bool { movements(daysAgo: 1).contains { $0.type == type } }
}

public extension Calendar {
    /// Gregorian calendar with Monday as the first day of the week.
    static var lumi: Calendar {
        var cal = Calendar(identifier: .gregorian)
        cal.firstWeekday = 2
        cal.minimumDaysInFirstWeek = 4
        return cal
    }
}
