import Foundation
import SwiftData
import LumiCore

// SwiftData models from SPEC.md "Core data model".
// Enums are stored as raw strings so the schema stays simple and CloudKit-friendly
// (every property has a default, no unique constraints, optional relationships).

@Model
final class Profile {
    var name: String = ""
    /// Minutes after midnight.
    var workStartMinutes: Int = 9 * 60
    var workEndMinutes: Int = 17 * 60
    /// Calendar weekdays (1 = Sunday … 7 = Saturday).
    var workdays: [Int] = [2, 3, 4, 5, 6]
    var yogaReminderMinutes: Int = 20 * 60
    var bikramPlanningWeekday: Int = 1
    var bikramPlanningMinutes: Int = 19 * 60
    var protectedJointsRaw: [String] = Joint.allCases.map(\.rawValue)
    var movesMarkedFine: [String] = []
    var equipment: [String] = [
        "Condo gym: dumbbells up to 35 lb, cable station (handles, bar), ankle straps",
        "Condo cardio: treadmill, bike, elliptical",
        "Condo pool: laps",
        "Outdoors: walks",
        "Bikram studio: 9:00am or 11:30am classes",
        "Other gym: full gym (occasional)",
    ]
    var dumbbells: [Double] = Progression.defaultDumbbells
    var cycleSyncEnabled: Bool = true
    var cycleLength: Int = 28
    var lastPeriodStart: Date?
    var voiceEnabled: Bool = true
    var voiceIdentifier: String?
    var createdAt: Date = Date()

    init() {}

    var protectedJoints: Set<Joint> {
        get { Set(protectedJointsRaw.compactMap(Joint.init(rawValue:))) }
        set { protectedJointsRaw = newValue.map(\.rawValue).sorted() }
    }

    func isWorkday(_ date: Date, calendar: Calendar = .lumi) -> Bool {
        workdays.contains(calendar.component(.weekday, from: date))
    }

    /// Cycle day from her own logged period start (Apple Health arrives in phase 5).
    func cycleDay(on date: Date, calendar: Calendar = .lumi) -> Int? {
        guard let start = lastPeriodStart else { return nil }
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: start),
                                           to: calendar.startOfDay(for: date)).day ?? -1
        guard days >= 0 else { return nil }
        return days % max(21, cycleLength) + 1
    }
}

@Model
final class CheckIn {
    /// Start of the day this check-in belongs to.
    var date: Date = Date()
    var createdAt: Date = Date()
    var energy: Int = 3
    var moodRaw: String?
    var sleepRaw: String = SleepFeel.okay.rawValue
    var bodyTagsRaw: [String] = []
    var minutesAvailable: Int = TimeAvailable.fortyFive.rawValue
    var note: String = ""
    var skipped: Bool = false
    // Health snapshot (filled from Apple Health in phase 5).
    var sleepHours: Double?
    var steps: Int?
    var cycleDay: Int?

    init(date: Date) { self.date = date }

    var mood: Mood? { moodRaw.flatMap(Mood.init(rawValue:)) }
    var sleep: SleepFeel { SleepFeel(rawValue: sleepRaw) ?? .okay }
    var bodyTags: Set<BodyTag> { Set(bodyTagsRaw.compactMap(BodyTag.init(rawValue:))) }
    var time: TimeAvailable { TimeAvailable(rawValue: minutesAvailable) ?? .fortyFive }

    func snapshot(cycleLength: Int) -> CheckInSnapshot {
        CheckInSnapshot(energy: energy, mood: mood, sleep: sleep, body: bodyTags, time: time,
                        sleepHours: sleepHours, cycleDay: cycleDay, cycleLength: cycleLength)
    }
}

@Model
final class DayPlan {
    var date: Date = Date()
    var levelRaw: Int = Level.steady.rawValue
    var mainTypeRaw: String = MovementType.walk.rawValue
    var title: String = ""
    var reason: String = ""
    var walkBreakTarget: Int = 0
    var yogaStylesRaw: [String] = []
    var responseRaw: String = PlanResponse.pending.rawValue
    /// Types she swapped away from today.
    var swappedAwayRaw: [String] = []
    var notTodayOfferShown: Bool = false
    /// The full engine output, so the session doesn't change under her during the day.
    var resultData: Data?
    @Relationship(deleteRule: .nullify, inverse: \Session.plan) var sessions: [Session]? = []

    init(date: Date) { self.date = date }

    var level: Level { Level(rawValue: levelRaw) ?? .steady }
    var mainType: MovementType { MovementType(rawValue: mainTypeRaw) ?? .walk }
    var response: PlanResponse {
        get { PlanResponse(rawValue: responseRaw) ?? .pending }
        set { responseRaw = newValue.rawValue }
    }
    var yogaStyles: [YogaStyle] { yogaStylesRaw.compactMap(YogaStyle.init(rawValue:)) }

    var result: DayPlanResult? {
        get { resultData.flatMap { try? JSONDecoder().decode(DayPlanResult.self, from: $0) } }
        set {
            resultData = newValue.flatMap { try? JSONEncoder().encode($0) }
            guard let r = newValue else { return }
            levelRaw = r.level.rawValue
            mainTypeRaw = r.main.type.rawValue
            title = r.main.title
            reason = r.reason
            walkBreakTarget = r.walkBreakTarget
            yogaStylesRaw = r.yogaStyles.map(\.rawValue)
        }
    }
}

@Model
final class Session {
    var typeRaw: String = MovementType.walk.rawValue
    var levelRaw: Int = Level.steady.rawValue
    var start: Date = Date()
    var durationMinutes: Int = 30
    var place: String = ""
    var strengthTemplateRaw: String?
    /// better / same / worse
    var feelAfterRaw: String?
    var moodAfterRaw: String?
    var note: String = ""
    var fromPlan: Bool = true
    var writtenToHealth: Bool = false
    var plan: DayPlan?
    @Relationship(deleteRule: .cascade, inverse: \SetLog.session) var sets: [SetLog]? = []

    init(type: MovementType, level: Level, start: Date = Date()) {
        self.typeRaw = type.rawValue
        self.levelRaw = level.rawValue
        self.start = start
    }

    var type: MovementType { MovementType(rawValue: typeRaw) ?? .walk }
    var level: Level { Level(rawValue: levelRaw) ?? .steady }
    var feelAfter: FeelAfter? { feelAfterRaw.flatMap(FeelAfter.init(rawValue:)) }

    var asDoneMovement: DoneMovement {
        DoneMovement(date: start, type: type, level: level,
                     strengthTemplate: strengthTemplateRaw.flatMap(StrengthTemplate.init(rawValue:)))
    }
}

enum FeelAfter: String, CaseIterable, Codable {
    case better, same, worse

    var label: String {
        switch self {
        case .better: "Better"
        case .same: "About the same"
        case .worse: "Not great"
        }
    }
    var emoji: String {
        switch self {
        case .better: "🌞"
        case .same: "🌤️"
        case .worse: "🌥️"
        }
    }
}

@Model
final class Exercise {
    /// Matches `ExerciseInfo.id` in LumiCore.
    var key: String = ""
    var name: String = ""
    var equipmentRaw: String = ""
    var muscleRaw: String = ""
    var loadLowBack: Int = 0
    var loadKnees: Int = 0
    var loadShoulders: Int = 0
    var cues: String = ""
    var gentlerSwapKey: String?
    var isFavorite: Bool = false

    init(_ info: ExerciseInfo) {
        key = info.id
        name = info.name
        equipmentRaw = info.equipment.rawValue
        muscleRaw = info.muscle.rawValue
        loadLowBack = info.load.lowBack
        loadKnees = info.load.knees
        loadShoulders = info.load.shouldersNeck
        cues = info.cues
        gentlerSwapKey = info.gentlerSwapID
    }

    var muscle: MuscleGroup { MuscleGroup(rawValue: muscleRaw) ?? .core }
    var equipment: Equipment { Equipment(rawValue: equipmentRaw) ?? .bodyweight }
    var info: ExerciseInfo? { ExerciseLibrary.byID(key) }
}

@Model
final class SetLog {
    var session: Session?
    var exerciseKey: String = ""
    var date: Date = Date()
    var weight: Double?
    var reps: Int = 10
    var feelRaw: String = SetFeel.justRight.rawValue

    init(exerciseKey: String, weight: Double?, reps: Int, feel: SetFeel) {
        self.exerciseKey = exerciseKey
        self.weight = weight
        self.reps = reps
        self.feelRaw = feel.rawValue
    }

    var feel: SetFeel { SetFeel(rawValue: feelRaw) ?? .justRight }
    var asLoggedSet: LoggedSet { LoggedSet(date: date, weight: weight, reps: reps, feel: feel) }
}

@Model
final class YogaVideo {
    var url: String = ""
    var title: String = ""
    var minutes: Int = 30
    var stylesRaw: [String] = []
    var isFavorite: Bool = false
    var timesUsed: Int = 0
    var lastUsed: Date?
    var addedAt: Date = Date()

    init(url: String, title: String, minutes: Int, styles: [YogaStyle]) {
        self.url = url
        self.title = title
        self.minutes = minutes
        self.stylesRaw = styles.map(\.rawValue)
    }

    var styles: Set<YogaStyle> { Set(stylesRaw.compactMap(YogaStyle.init(rawValue:))) }
    var info: YogaVideoInfo {
        YogaVideoInfo(id: url, title: title, minutes: minutes, styles: styles, isFavorite: isFavorite, lastUsed: lastUsed)
    }
}

@Model
final class BikramClass {
    var date: Date = Date()
    /// "9:00" or "11:30"
    var time: String = "9:00"
    /// planned / went / skipped (shown kindly)
    var status: String = "planned"
    var calendarEventID: String?

    init(date: Date, time: String) {
        self.date = date
        self.time = time
    }
}

@Model
final class PreferenceScore {
    var workoutTypeRaw: String = ""
    var situationKey: String = ""
    var score: Double = 0

    init(type: MovementType, situationKey: String) {
        self.workoutTypeRaw = type.rawValue
        self.situationKey = situationKey
    }
}

enum LumiSchema {
    static let models: [any PersistentModel.Type] = [
        Profile.self, CheckIn.self, DayPlan.self, Session.self, Exercise.self,
        SetLog.self, YogaVideo.self, BikramClass.self, PreferenceScore.self,
    ]
}
