import Foundation

/// Writes the one-line "why" in Lumi's voice: short, warm, specific. Never "crush it", "no excuses" or "burn".
public enum ReasonWriter {
    public static let bannedPhrases = ["crush", "no excuses", "burn", "missed", "streak", "calorie", "weight loss", "lazy", "should have"]

    public static func reason(ctx: PlanContext, decision: LevelDecision, main: SessionPlan, yoga: YogaStyle?) -> String {
        let feeling = feelingPhrase(ctx: ctx, decision: decision)
        let suggestion = suggestionPhrase(main: main, yoga: yoga, ctx: ctx, decision: decision)
        return "\(feeling) \(suggestion)"
    }

    static func feelingPhrase(ctx: PlanContext, decision: LevelDecision) -> String {
        let c = ctx.checkIn
        var parts: [String] = []

        if c.energy <= 2 { parts.append("Energy's low") }
        else if c.energy >= 4 && c.sleep == .rested { parts.append("You're rested and bright") }
        else if c.sleep == .tired || (c.sleepHours ?? 8) < 6 { parts.append("Sleep was short") }
        else { parts.append("You're feeling steady") }

        if c.body.contains(.tightHips) { parts.append("your hips feel tight") }
        else if c.body.contains(.achyBack) { parts.append("your back is achy") }
        else if c.body.contains(.soreLegs) { parts.append("your legs are sore") }
        else if c.body.contains(.cramps) { parts.append("cramps are around") }
        else if c.body.contains(.stiffNeck) { parts.append("your neck is stiff") }

        var sentence = parts.joined(separator: " and ")
        if decision.cappedAfterHardDay {
            sentence += ", and yesterday was a big day"
        } else if let phase = decision.cycleNudge {
            switch phase {
            case .earlyPeriod: sentence += ", and it's early in your period"
            case .lateLuteal: sentence += ", and it's the week before your period"
            case .follicular, .ovulation: sentence += ", and this is a strong week in your cycle"
            case .earlyLuteal: break
            }
        }
        return sentence + "."
    }

    static func suggestionPhrase(main: SessionPlan, yoga: YogaStyle?, ctx: PlanContext, decision: LevelDecision) -> String {
        let move: String = switch main.type {
        case .strength: ctx.checkIn.body.contains(.soreLegs) ? "an upper-body strength session" : "a \(main.level.label.lowercased()) strength session"
        case .cardio: main.level == .strong ? "some cardio intervals" : "easy-going cardio"
        case .swim: main.level == .gentle ? "a gentle swim" : "a swim"
        case .walk: main.level == .gentle ? "a sunshine walk" : "a walk outside"
        case .bikram: "your Bikram class"
        }
        if let yoga {
            return "How about \(move) and \(yoga.label.lowercased()) yoga tonight?"
        }
        return "How about \(move)?"
    }
}
