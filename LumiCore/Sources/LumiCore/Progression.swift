import Foundation

/// One logged set, as the progression rules see it.
public struct LoggedSet: Sendable, Equatable {
    public var date: Date
    public var weight: Double?   // lb; nil for bodyweight
    public var reps: Int
    public var feel: SetFeel

    public init(date: Date, weight: Double?, reps: Int, feel: SetFeel) {
        self.date = date
        self.weight = weight
        self.reps = reps
        self.feel = feel
    }
}

public enum ProgressionAdvice: Sendable, Equatable {
    /// No history yet: pick a comfortable starting weight.
    case findStartingWeight
    case keep(weight: Double?)
    case increaseWeight(from: Double, to: Double)
    case addReps(weight: Double?, reps: Int)
    case lowerWeight(from: Double, to: Double)
    /// At the top dumbbell: slower tempo or a single-arm/single-leg version.
    case progressVariation(weight: Double?, suggestion: String)

    public var message: String {
        switch self {
        case .findStartingWeight: "Start with a weight that feels comfortable for every rep."
        case .keep(let w): w.map { "Stay with \(Self.fmt($0)) lb today." } ?? "Same as last time feels right."
        case .increaseWeight(_, let to): "You've made this look easy. Try \(Self.fmt(to)) lb?"
        case .addReps(_, let reps): "Feeling easy? Try \(reps) reps."
        case .lowerWeight(_, let to): "Let's ease to \(Self.fmt(to)) lb and enjoy it."
        case .progressVariation(_, let s): s
        }
    }

    static func fmt(_ w: Double) -> String {
        w.truncatingRemainder(dividingBy: 1) == 0 ? String(Int(w)) : String(format: "%.1f", w)
    }
}

/// Strength progression rules from SPEC.md.
public enum Progression {
    public static let defaultDumbbells: [Double] = [5, 8, 10, 12, 15, 17.5, 20, 25, 30, 35]

    /// - Parameters:
    ///   - sets: her logged sets for this exercise, any order.
    ///   - repRange: the prescribed range today.
    ///   - level: today's level. Never increase on Gentle days.
    public static func advise(exercise: ExerciseInfo, sets: [LoggedSet], repRange: ClosedRange<Int>,
                              level: Level, calendar: Calendar = .lumi,
                              dumbbells: [Double] = defaultDumbbells) -> ProgressionAdvice {
        // Collapse to one "top set" per session day: heaviest weight, then most reps.
        let byDay = Dictionary(grouping: sets) { calendar.startOfDay(for: $0.date) }
        let sessions = byDay.keys.sorted().compactMap { day in
            byDay[day]?.max { a, b in
                (a.weight ?? 0, a.reps) < (b.weight ?? 0, b.reps)
            }
        }
        guard let last = sessions.last else { return .findStartingWeight }
        let previous = sessions.dropLast().last

        if last.feel == .hard {
            // Two hard sessions in a row: ease down a step. One: keep.
            if previous?.feel == .hard, let w = last.weight, let lower = dumbbells.last(where: { $0 < w }),
               exercise.equipment == .dumbbell {
                return .lowerWeight(from: w, to: lower)
            }
            return .keep(weight: last.weight)
        }

        let easyAtTop: (LoggedSet) -> Bool = { $0.feel == .easy && $0.reps >= repRange.upperBound }
        guard easyAtTop(last), let previous, easyAtTop(previous),
              (previous.weight ?? 0) == (last.weight ?? 0) else {
            return .keep(weight: last.weight)
        }
        guard level != .gentle else { return .keep(weight: last.weight) }

        if exercise.equipment == .dumbbell, let w = last.weight {
            if let next = dumbbells.first(where: { $0 > w }) {
                return .increaseWeight(from: w, to: next)
            }
            // At the heaviest dumbbell (35 lb): reps, then tempo or single-side.
            if last.reps < repRange.upperBound + 4 {
                return .addReps(weight: w, reps: last.reps + 2)
            }
            return .progressVariation(weight: w, suggestion: exercise.isUnilateral
                ? "Try a slow 3-second lowering on every rep."
                : "Try a single-arm or single-leg version, or a slow 3-second lowering.")
        }
        return .addReps(weight: last.weight, reps: last.reps + 2)
    }
}
