import Foundation

// Shared vocabulary for check-ins, plans and the exercise library.
// Raw values are stable strings so they can be stored in SwiftData as-is.

public enum Mood: String, CaseIterable, Codable, Sendable {
    case calm, happy, anxious, sad, restless, flat

    public var label: String { rawValue.capitalized }
    public var emoji: String {
        switch self {
        case .calm: "🌊"
        case .happy: "☀️"
        case .anxious: "🌪️"
        case .sad: "🌧️"
        case .restless: "🦋"
        case .flat: "☁️"
        }
    }
}

public enum SleepFeel: String, CaseIterable, Codable, Sendable {
    case rested, okay, tired

    public var label: String { rawValue.capitalized }
}

public enum BodyTag: String, CaseIterable, Codable, Sendable {
    case tightHips, soreLegs, achyBack, stiffNeck, achyKnees, cramps, bloated, feelingStrong

    public var label: String {
        switch self {
        case .tightHips: "Tight hips"
        case .soreLegs: "Sore legs"
        case .achyBack: "Achy back"
        case .stiffNeck: "Stiff neck"
        case .achyKnees: "Achy knees"
        case .cramps: "Cramps"
        case .bloated: "Bloated"
        case .feelingStrong: "Feeling strong"
        }
    }

    /// The joint this tag asks us to protect today, if any.
    public var flaggedJoint: Joint? {
        switch self {
        case .achyBack: .lowBack
        case .stiffNeck: .shouldersNeck
        case .achyKnees: .knees
        default: nil
        }
    }
}

/// Minutes she has today. 60 means "60+".
public enum TimeAvailable: Int, CaseIterable, Codable, Sendable {
    case fifteen = 15, thirty = 30, fortyFive = 45, sixtyPlus = 60

    public var label: String { self == .sixtyPlus ? "60+ min" : "\(rawValue) min" }
}

public enum Joint: String, CaseIterable, Codable, Sendable {
    case lowBack, knees, shouldersNeck

    public var label: String {
        switch self {
        case .lowBack: "Low back"
        case .knees: "Knees"
        case .shouldersNeck: "Shoulders & neck"
        }
    }
}

public enum Level: Int, CaseIterable, Codable, Comparable, Sendable {
    case gentle = 0, steady = 1, strong = 2

    public var label: String {
        switch self {
        case .gentle: "Gentle"
        case .steady: "Steady"
        case .strong: "Strong"
        }
    }

    public static func < (a: Level, b: Level) -> Bool { a.rawValue < b.rawValue }

    public var gentler: Level { Level(rawValue: max(0, rawValue - 1))! }
    public var stronger: Level { Level(rawValue: min(2, rawValue + 1))! }
}

public enum CyclePhase: String, CaseIterable, Codable, Sendable {
    /// Period days 1–3.
    case earlyPeriod
    /// Rest of the period plus the follicular phase.
    case follicular
    case ovulation
    case earlyLuteal
    case lateLuteal

    public var label: String {
        switch self {
        case .earlyPeriod: "Period"
        case .follicular: "Follicular"
        case .ovulation: "Ovulation"
        case .earlyLuteal: "Luteal"
        case .lateLuteal: "Late luteal"
        }
    }

    /// Maps a cycle day (1 = first day of period) to a phase, scaled to her cycle length.
    public static func from(cycleDay: Int, cycleLength: Int = 28) -> CyclePhase? {
        guard cycleDay >= 1 else { return nil }
        let length = max(21, min(40, cycleLength))
        // Luteal phase is roughly constant (~14 days); ovulation sits just before it.
        let ovulationDay = length - 14
        let day = ((cycleDay - 1) % length) + 1
        switch day {
        case 1...3: return .earlyPeriod
        case ..<(ovulationDay - 1): return .follicular
        case (ovulationDay - 1)...(ovulationDay + 1): return .ovulation
        case ..<(length - 6): return .earlyLuteal
        default: return .lateLuteal
        }
    }
}

public enum MovementType: String, CaseIterable, Codable, Sendable {
    case strength, cardio, swim, walk, bikram

    public var label: String {
        switch self {
        case .strength: "Strength"
        case .cardio: "Cardio"
        case .swim: "Swim"
        case .walk: "Outdoor walk"
        case .bikram: "Bikram"
        }
    }

    public var symbol: String {
        switch self {
        case .strength: "dumbbell.fill"
        case .cardio: "figure.run"
        case .swim: "figure.pool.swim"
        case .walk: "sun.max.fill"
        case .bikram: "flame.fill"
        }
    }

    /// Whether it counts toward the 4–5 weekly workouts. Walks are movement, not "workouts".
    public var countsAsWorkout: Bool { self != .walk }
}

public enum YogaStyle: String, CaseIterable, Codable, Sendable {
    case vinyasa, yin, restorative, hips, backCare, flow

    public var label: String {
        switch self {
        case .backCare: "Back care"
        default: rawValue.capitalized
        }
    }
}

public enum SetFeel: String, CaseIterable, Codable, Sendable {
    case easy, justRight, hard

    public var label: String {
        switch self {
        case .easy: "Easy"
        case .justRight: "Just right"
        case .hard: "Hard"
        }
    }
}

public enum PlanResponse: String, CaseIterable, Codable, Sendable {
    case pending, accepted, swapped, gentler, notToday
}
