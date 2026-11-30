import XCTest
@testable import LumiCore

final class JointFilteringTests: XCTestCase {
    let wed = Calendar.lumi.date(from: DateComponents(year: 2026, month: 12, day: 2, hour: 8))!

    func ctx(_ body: Set<BodyTag> = [], fine: Set<String> = [], protected: Set<Joint> = Set(Joint.allCases)) -> PlanContext {
        PlanContext(date: wed, checkIn: .init(energy: 4, sleep: .rested, body: body),
                    protectedJoints: protected, movesMarkedFine: fine)
    }

    func mainMoves(_ c: PlanContext, level: Level = .strong) -> [ExerciseInfo] {
        SessionBuilder.strength(level: level, ctx: c).allItems.compactMap { $0.exerciseID.flatMap(ExerciseLibrary.byID) }
    }

    func testLibraryHasAbout40Moves() {
        XCTAssertGreaterThanOrEqual(ExerciseLibrary.all.count, 38)
        XCTAssertEqual(Set(ExerciseLibrary.all.map(\.id)).count, ExerciseLibrary.all.count, "duplicate ids")
    }

    func testEveryLoadedMoveHasAStrictlyGentlerSwap() {
        for ex in ExerciseLibrary.all where ex.load.max > 0 {
            guard let swapID = ex.gentlerSwapID, let swap = ExerciseLibrary.byID(swapID) else {
                return XCTFail("\(ex.name) has no valid gentler swap")
            }
            let total = { (l: JointLoad) in l.lowBack + l.knees + l.shouldersNeck }
            XCTAssertLessThan(total(swap.load), total(ex.load), "\(ex.name) → \(swap.name)")
        }
        for ex in ExerciseLibrary.all {
            if let id = ex.gentlerSwapID { XCTAssertNotNil(ExerciseLibrary.byID(id), "\(ex.id) swap \(id) missing") }
        }
    }

    func testDefaultExcludesHeavyJointLoads() {
        for ex in mainMoves(ctx()) { XCTAssertLessThanOrEqual(ex.load.max, 1, ex.name) }
        for level in Level.allCases {
            for ex in mainMoves(ctx(), level: level) { XCTAssertLessThanOrEqual(ex.load.max, 1, ex.name) }
        }
    }

    func testAchyBackRemovesAllBackLoad() {
        // Achy back also makes the day Gentle, but if she chooses strength the moves must be back-safe.
        for level in Level.allCases {
            for ex in mainMoves(ctx([.achyBack]), level: level) { XCTAssertEqual(ex.load.lowBack, 0, ex.name) }
        }
    }

    func testAchyKneesAndStiffNeck() {
        for ex in mainMoves(ctx([.achyKnees])) { XCTAssertEqual(ex.load.knees, 0, ex.name) }
        for ex in mainMoves(ctx([.stiffNeck])) { XCTAssertEqual(ex.load.shouldersNeck, 0, ex.name) }
    }

    func testMarkedFineAllowsALoadTwoMove() {
        let goblet = ExerciseLibrary.byID("goblet-squat")!
        XCTAssertFalse(SessionBuilder.isAllowed(goblet, ctx: ctx()))
        XCTAssertTrue(SessionBuilder.isAllowed(goblet, ctx: ctx(fine: ["goblet-squat"])))
        // …but never on a day she flagged that joint.
        XCTAssertFalse(SessionBuilder.isAllowed(goblet, ctx: ctx([.achyKnees], fine: ["goblet-squat"])))
    }

    func testTemplatesMatchSpec() {
        let strong = SessionBuilder.strength(level: .strong, ctx: ctx())
        let main = strong.blocks.first { $0.title == "Main moves" }!.items
        XCTAssertTrue((5...6).contains(main.count))
        XCTAssertTrue(main.allSatisfy { $0.sets == 3 && $0.repRange == 8...12 })
        XCTAssertNotNil(strong.blocks.first { $0.title == "Core finisher" })
        XCTAssertNotNil(strong.blocks.first { $0.title == "Warm-up" })
        XCTAssertNotNil(strong.blocks.first { $0.title == "Cool-down" })

        let steady = SessionBuilder.strength(level: .steady, ctx: ctx())
        let steadyMain = steady.blocks.first { $0.title == "Main moves" }!.items
        XCTAssertTrue((4...5).contains(steadyMain.count))
        XCTAssertTrue(steadyMain.allSatisfy { (2...3).contains($0.sets) })

        let gentle = SessionBuilder.strength(level: .gentle, ctx: ctx())
        let gentleMain = gentle.blocks.first { $0.title == "Main moves" }!.items
        XCTAssertEqual(gentleMain.count, 4)
        XCTAssertTrue(gentleMain.allSatisfy { $0.sets == 2 })
        XCTAssertEqual(gentle.blocks.first { $0.title == "Cool-down" }!.items.count, 3) // extra mobility
        XCTAssertNotNil(gentle.note)

        XCTAssertEqual(SessionBuilder.cardio(level: .steady).minutes, 30...30)
        XCTAssertEqual(SessionBuilder.swim(level: .gentle, time: .thirty).minutes, 15...20)
        XCTAssertEqual(SessionBuilder.walk(level: .strong, time: .sixtyPlus).minutes, 40...45)
    }
}

final class ProgressionTests: XCTestCase {
    let cal = Calendar.lumi
    func d(_ day: Int) -> Date { cal.date(from: DateComponents(year: 2026, month: 11, day: day, hour: 18))! }
    let press = ExerciseLibrary.byID("incline-db-press")!

    func testNoHistory() {
        XCTAssertEqual(Progression.advise(exercise: press, sets: [], repRange: 8...12, level: .steady), .findStartingWeight)
    }

    func testEasyAtTopTwiceSuggestsNextDumbbell() {
        let sets = [LoggedSet(date: d(10), weight: 20, reps: 12, feel: .easy),
                    LoggedSet(date: d(13), weight: 20, reps: 12, feel: .easy)]
        XCTAssertEqual(Progression.advise(exercise: press, sets: sets, repRange: 8...12, level: .steady),
                       .increaseWeight(from: 20, to: 25))
    }

    func testEasyOnlyOnceKeeps() {
        let sets = [LoggedSet(date: d(10), weight: 20, reps: 12, feel: .justRight),
                    LoggedSet(date: d(13), weight: 20, reps: 12, feel: .easy)]
        XCTAssertEqual(Progression.advise(exercise: press, sets: sets, repRange: 8...12, level: .steady), .keep(weight: 20))
    }

    func testEasyButNotAtTopKeeps() {
        let sets = [LoggedSet(date: d(10), weight: 20, reps: 10, feel: .easy),
                    LoggedSet(date: d(13), weight: 20, reps: 10, feel: .easy)]
        XCTAssertEqual(Progression.advise(exercise: press, sets: sets, repRange: 8...12, level: .steady), .keep(weight: 20))
    }

    func testNeverIncreaseOnGentleDays() {
        let sets = [LoggedSet(date: d(10), weight: 20, reps: 12, feel: .easy),
                    LoggedSet(date: d(13), weight: 20, reps: 12, feel: .easy)]
        XCTAssertEqual(Progression.advise(exercise: press, sets: sets, repRange: 8...12, level: .gentle), .keep(weight: 20))
    }

    func testHardKeepsThenLowers() {
        let once = [LoggedSet(date: d(13), weight: 25, reps: 8, feel: .hard)]
        XCTAssertEqual(Progression.advise(exercise: press, sets: once, repRange: 8...12, level: .strong), .keep(weight: 25))
        let twice = [LoggedSet(date: d(10), weight: 25, reps: 8, feel: .hard),
                     LoggedSet(date: d(13), weight: 25, reps: 7, feel: .hard)]
        XCTAssertEqual(Progression.advise(exercise: press, sets: twice, repRange: 8...12, level: .strong),
                       .lowerWeight(from: 25, to: 20))
    }

    func testAtThirtyFiveProgressWithRepsThenVariation() {
        let sets = [LoggedSet(date: d(10), weight: 35, reps: 12, feel: .easy),
                    LoggedSet(date: d(13), weight: 35, reps: 12, feel: .easy)]
        XCTAssertEqual(Progression.advise(exercise: press, sets: sets, repRange: 8...12, level: .strong),
                       .addReps(weight: 35, reps: 14))
        let many = [LoggedSet(date: d(10), weight: 35, reps: 16, feel: .easy),
                    LoggedSet(date: d(13), weight: 35, reps: 16, feel: .easy)]
        guard case .progressVariation = Progression.advise(exercise: press, sets: many, repRange: 8...12, level: .strong) else {
            return XCTFail("expected a variation")
        }
    }

    func testCableMovesProgressWithReps() {
        let row = ExerciseLibrary.byID("cable-row")!
        let sets = [LoggedSet(date: d(10), weight: 40, reps: 12, feel: .easy),
                    LoggedSet(date: d(13), weight: 40, reps: 12, feel: .easy)]
        XCTAssertEqual(Progression.advise(exercise: row, sets: sets, repRange: 8...12, level: .steady),
                       .addReps(weight: 40, reps: 14))
    }

    func testUsesTopSetPerDay() {
        let sets = [LoggedSet(date: d(10), weight: 15, reps: 12, feel: .hard),
                    LoggedSet(date: d(10), weight: 20, reps: 12, feel: .easy),
                    LoggedSet(date: d(13), weight: 20, reps: 12, feel: .easy)]
        XCTAssertEqual(Progression.advise(exercise: press, sets: sets, repRange: 8...12, level: .steady),
                       .increaseWeight(from: 20, to: 25))
    }
}

final class YogaPickerTests: XCTestCase {
    func testPicksBestStyleMatchThenLeastRecent() {
        let old = Date(timeIntervalSince1970: 0)
        let videos = [
            YogaVideoInfo(id: "1", title: "Power flow", minutes: 30, styles: [.vinyasa, .flow]),
            YogaVideoInfo(id: "2", title: "Yin hips", minutes: 25, styles: [.yin, .hips], lastUsed: Date()),
            YogaVideoInfo(id: "3", title: "Deep hips", minutes: 20, styles: [.hips, .yin], lastUsed: old),
        ]
        XCTAssertEqual(YogaPicker.pick(from: videos, styles: [.hips, .yin])?.id, "3")
        XCTAssertEqual(YogaPicker.pick(from: videos, styles: [.vinyasa])?.id, "1")
        XCTAssertNil(YogaPicker.pick(from: [], styles: [.yin]))
    }
}
