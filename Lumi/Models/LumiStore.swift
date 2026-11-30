import Foundation
import SwiftData
import LumiCore

/// Reads and writes SwiftData on behalf of the views, and bridges to the pure plan engine.
@MainActor
struct LumiStore {
    let context: ModelContext
    var calendar: Calendar = .lumi

    // MARK: Seeding

    /// First launch: the seeded profile and the exercise library. Safe to call every launch.
    func seedIfNeeded() {
        if (try? context.fetchCount(FetchDescriptor<Profile>())) ?? 0 == 0 {
            context.insert(Profile())
        }
        let existing = Set(((try? context.fetch(FetchDescriptor<Exercise>())) ?? []).map(\.key))
        for info in ExerciseLibrary.all where !existing.contains(info.id) {
            context.insert(Exercise(info))
        }
        try? context.save()
    }

    // MARK: Fetching

    var profile: Profile {
        if let p = try? context.fetch(FetchDescriptor<Profile>()).first { return p }
        let p = Profile()
        context.insert(p)
        return p
    }

    func dayRange(_ date: Date) -> (Date, Date) {
        let start = calendar.startOfDay(for: date)
        return (start, calendar.date(byAdding: .day, value: 1, to: start)!)
    }

    func checkIn(on date: Date = Date()) -> CheckIn? {
        let (start, end) = dayRange(date)
        var d = FetchDescriptor<CheckIn>(predicate: #Predicate { $0.date >= start && $0.date < end },
                                         sortBy: [SortDescriptor(\.createdAt, order: .reverse)])
        d.fetchLimit = 1
        return try? context.fetch(d).first
    }

    func plan(on date: Date = Date()) -> DayPlan? {
        let (start, end) = dayRange(date)
        var d = FetchDescriptor<DayPlan>(predicate: #Predicate { $0.date >= start && $0.date < end })
        d.fetchLimit = 1
        return try? context.fetch(d).first
    }

    func sessions(since date: Date) -> [Session] {
        let d = FetchDescriptor<Session>(predicate: #Predicate { $0.start >= date },
                                         sortBy: [SortDescriptor(\.start)])
        return (try? context.fetch(d)) ?? []
    }

    func bikramClass(on date: Date = Date()) -> BikramClass? {
        let (start, end) = dayRange(date)
        let d = FetchDescriptor<BikramClass>(predicate: #Predicate { $0.date >= start && $0.date < end })
        return ((try? context.fetch(d)) ?? []).first { $0.status != "skipped" }
    }

    func setLogs(for exerciseKey: String) -> [SetLog] {
        let d = FetchDescriptor<SetLog>(predicate: #Predicate { $0.exerciseKey == exerciseKey },
                                        sortBy: [SortDescriptor(\.date)])
        return (try? context.fetch(d)) ?? []
    }

    // MARK: Check-in

    @discardableResult
    func saveCheckIn(energy: Int, mood: Mood?, sleep: SleepFeel, body: Set<BodyTag>,
                     time: TimeAvailable, note: String, skipped: Bool = false, date: Date = Date()) -> CheckIn {
        let p = profile
        let c = checkIn(on: date) ?? {
            let new = CheckIn(date: calendar.startOfDay(for: date))
            context.insert(new)
            return new
        }()
        c.createdAt = date
        c.energy = energy
        c.moodRaw = mood?.rawValue
        c.sleepRaw = sleep.rawValue
        c.bodyTagsRaw = body.map(\.rawValue).sorted()
        c.minutesAvailable = time.rawValue
        c.note = note
        c.skipped = skipped
        c.cycleDay = p.cycleSyncEnabled ? p.cycleDay(on: date, calendar: calendar) : nil
        try? context.save()
        return c
    }

    // MARK: Plan

    func planContext(for checkIn: CheckIn, date: Date = Date(), excluded: Set<MovementType> = []) -> PlanContext {
        let p = profile
        let since = calendar.date(byAdding: .day, value: -10, to: calendar.startOfDay(for: date))!
        let history = sessions(since: since)
            .filter { !calendar.isDate($0.start, inSameDayAs: date) }
            .map(\.asDoneMovement)
        return PlanContext(
            date: date,
            calendar: calendar,
            checkIn: checkIn.snapshot(cycleLength: p.cycleLength),
            history: history,
            bikramBookedToday: bikramClass(on: date) != nil,
            isWorkday: p.isWorkday(date, calendar: calendar),
            cycleSyncEnabled: p.cycleSyncEnabled,
            protectedJoints: p.protectedJoints,
            movesMarkedFine: Set(p.movesMarkedFine),
            preferences: [:],   // learned preferences arrive in phase 9
            excludedTypes: excluded
        )
    }

    /// Builds (or rebuilds) today's plan from the latest check-in.
    @discardableResult
    func makeTodaysPlan(date: Date = Date()) -> DayPlan? {
        guard let c = checkIn(on: date) else { return nil }
        let result = PlanEngine.makePlan(planContext(for: c, date: date))
        let plan = self.plan(on: date) ?? {
            let new = DayPlan(date: calendar.startOfDay(for: date))
            context.insert(new)
            return new
        }()
        plan.result = result
        plan.response = .pending
        plan.swappedAwayRaw = []
        plan.notTodayOfferShown = false
        try? context.save()
        return plan
    }

    func swap(_ plan: DayPlan, date: Date = Date()) {
        guard let c = checkIn(on: date), let current = plan.result else { return }
        let excluded = Set(plan.swappedAwayRaw.compactMap(MovementType.init(rawValue:)))
        let ctx = planContext(for: c, date: date, excluded: excluded)
        let next = PlanEngine.swap(current, ctx: ctx)
        plan.swappedAwayRaw.append(current.main.type.rawValue)
        if Set(plan.swappedAwayRaw).count >= 4 { plan.swappedAwayRaw = [current.main.type.rawValue] }
        plan.result = next
        plan.response = .swapped
        try? context.save()
    }

    func gentler(_ plan: DayPlan, date: Date = Date()) {
        guard let c = checkIn(on: date), let current = plan.result else { return }
        plan.result = PlanEngine.gentler(current, ctx: planContext(for: c, date: date))
        plan.response = .gentler
        try? context.save()
    }

    /// She took the 10-minute alternative after "Not today".
    func acceptShortAlternative(_ plan: DayPlan) {
        guard var r = plan.result else { return }
        r.main = SessionBuilder.shortWalk(minutes: 10)
        r.level = .gentle
        r.reason = "A little fresh air still counts. Ten easy minutes, whenever suits you."
        plan.result = r
        plan.response = .gentler
        try? context.save()
    }

    func notToday(_ plan: DayPlan) {
        plan.response = .notToday
        try? context.save()
    }

    // MARK: Sessions

    @discardableResult
    func logSession(type: MovementType, level: Level, minutes: Int, feel: FeelAfter?, place: String = "",
                    plan: DayPlan? = nil, template: StrengthTemplate? = nil, note: String = "",
                    start: Date = Date()) -> Session {
        let s = Session(type: type, level: level, start: start)
        s.durationMinutes = minutes
        s.feelAfterRaw = feel?.rawValue
        s.place = place
        s.plan = plan
        s.fromPlan = plan != nil
        s.strengthTemplateRaw = template?.rawValue
        s.note = note
        context.insert(s)
        if let plan { plan.response = .accepted }
        try? context.save()
        return s
    }
}
