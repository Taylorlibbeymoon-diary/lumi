import XCTest
@testable import LumiCore

final class PlanEngineTests: XCTestCase {
    let cal = Calendar.lumi
    /// Wednesday 2 Dec 2026, 8am.
    lazy var wed = cal.date(from: DateComponents(year: 2026, month: 12, day: 2, hour: 8))!

    func day(_ offset: Int) -> Date { cal.date(byAdding: .day, value: offset, to: wed)! }

    func ctx(_ checkIn: CheckInSnapshot, history: [DoneMovement] = [], bikram: Bool = false,
             cycleSync: Bool = true, fine: Set<String> = [], prefs: [MovementType: Double] = [:]) -> PlanContext {
        PlanContext(date: wed, calendar: cal, checkIn: checkIn, history: history, bikramBookedToday: bikram,
                    cycleSyncEnabled: cycleSync, movesMarkedFine: fine, preferences: prefs)
    }

    // MARK: Step 2 – levels

    func testLowEnergyIsGentle() {
        XCTAssertEqual(PlanEngine.pickLevel(ctx(.init(energy: 2, sleep: .rested))).level, .gentle)
        XCTAssertEqual(PlanEngine.pickLevel(ctx(.init(energy: 1, sleep: .rested))).level, .gentle)
    }

    func testTiredOrShortSleepIsGentle() {
        XCTAssertEqual(PlanEngine.pickLevel(ctx(.init(energy: 5, sleep: .tired))).level, .gentle)
        XCTAssertEqual(PlanEngine.pickLevel(ctx(.init(energy: 5, sleep: .rested, sleepHours: 5.5))).level, .gentle)
    }

    func testEnergyThreeIsSteady() {
        XCTAssertEqual(PlanEngine.pickLevel(ctx(.init(energy: 3, sleep: .rested))).level, .steady)
    }

    func testHighEnergyAndRestedIsStrong() {
        XCTAssertEqual(PlanEngine.pickLevel(ctx(.init(energy: 4, sleep: .rested))).level, .strong)
        // High energy but only "okay" sleep stays Steady.
        XCTAssertEqual(PlanEngine.pickLevel(ctx(.init(energy: 5, sleep: .okay))).level, .steady)
    }

    func testCrampsOrAchyBackForceGentle() {
        XCTAssertEqual(PlanEngine.pickLevel(ctx(.init(energy: 5, sleep: .rested, body: [.cramps]))).level, .gentle)
        XCTAssertEqual(PlanEngine.pickLevel(ctx(.init(energy: 5, sleep: .rested, body: [.achyBack]))).level, .gentle)
    }

    func testSoreLegsKeepsLevelButFocusesUpperOrSwim() {
        let c = ctx(.init(energy: 4, sleep: .rested, body: [.soreLegs]))
        XCTAssertEqual(PlanEngine.pickLevel(c).level, .strong)
        let plan = PlanEngine.makePlan(c)
        XCTAssertTrue(plan.main.type == .swim || plan.main.type == .strength)
        if plan.main.type == .strength {
            let groups = plan.main.blocks.first { $0.title == "Main moves" }!.items
                .compactMap { $0.exerciseID.flatMap(ExerciseLibrary.byID)?.muscle }
            XCTAssertFalse(groups.contains { $0.isLowerBody })
        }
        // Strength with sore legs never includes lower-body main moves.
        let s = SessionBuilder.strength(level: .strong, ctx: c)
        let lower = s.blocks.first { $0.title == "Main moves" }!.items
            .compactMap { $0.exerciseID.flatMap(ExerciseLibrary.byID) }.filter { $0.muscle.isLowerBody }
        XCTAssertTrue(lower.isEmpty, "\(lower.map(\.name))")
    }

    // MARK: Cycle nudge

    func testPeriodDaysLeanGentlerByOneStep() {
        let d = PlanEngine.pickLevel(ctx(.init(energy: 4, sleep: .rested, cycleDay: 2)))
        XCTAssertEqual(d.checkInLevel, .strong)
        XCTAssertEqual(d.level, .steady)
        XCTAssertEqual(d.cycleNudge, .earlyPeriod)
    }

    func testLateLutealLeansGentler() {
        let d = PlanEngine.pickLevel(ctx(.init(energy: 3, sleep: .okay, cycleDay: 25)))
        XCTAssertEqual(d.level, .gentle)
    }

    func testFollicularCanLiftSteadyToStrong() {
        let d = PlanEngine.pickLevel(ctx(.init(energy: 3, sleep: .rested, cycleDay: 8)))
        XCTAssertEqual(d.level, .strong)
        XCTAssertEqual(d.cycleNudge, .follicular)
    }

    func testCycleNeverMovesMoreThanOneStep() {
        for day in 1...28 {
            for energy in 1...5 {
                for sleep in SleepFeel.allCases {
                    let d = PlanEngine.pickLevel(ctx(.init(energy: energy, sleep: sleep, cycleDay: day)))
                    XCTAssertLessThanOrEqual(abs(d.level.rawValue - d.checkInLevel.rawValue), 1)
                }
            }
        }
    }

    func testCheckInWinsOverCycle() {
        // Tired during a "strong" cycle week: still Gentle.
        let d = PlanEngine.pickLevel(ctx(.init(energy: 2, sleep: .tired, cycleDay: 8)))
        XCTAssertEqual(d.level, .gentle)
        XCTAssertNil(d.cycleNudge)
    }

    func testCycleSyncOff() {
        let d = PlanEngine.pickLevel(ctx(.init(energy: 4, sleep: .rested, cycleDay: 2), cycleSync: false))
        XCTAssertEqual(d.level, .strong)
        XCTAssertNil(d.cycleNudge)
    }

    func testCyclePhaseMapping() {
        XCTAssertEqual(CyclePhase.from(cycleDay: 1), .earlyPeriod)
        XCTAssertEqual(CyclePhase.from(cycleDay: 3), .earlyPeriod)
        XCTAssertEqual(CyclePhase.from(cycleDay: 4), .follicular)
        XCTAssertEqual(CyclePhase.from(cycleDay: 14), .ovulation)
        XCTAssertEqual(CyclePhase.from(cycleDay: 18), .earlyLuteal)
        XCTAssertEqual(CyclePhase.from(cycleDay: 25), .lateLuteal)
        XCTAssertEqual(CyclePhase.from(cycleDay: 29), .earlyPeriod) // wraps
        XCTAssertNil(CyclePhase.from(cycleDay: 0))
    }

    // MARK: Step 3 – main movement

    func testNoTwoHardDaysInARow() {
        let yesterdayBikram = [DoneMovement(date: day(-1), type: .bikram, level: .strong)]
        let plan = PlanEngine.makePlan(ctx(.init(energy: 5, sleep: .rested), history: yesterdayBikram))
        XCTAssertNotEqual(plan.level, .strong)
        XCTAssertTrue(plan.levelDecision.cappedAfterHardDay)

        let yesterdayStrong = [DoneMovement(date: day(-1), type: .strength, level: .strong, strengthTemplate: .a)]
        let plan2 = PlanEngine.makePlan(ctx(.init(energy: 5, sleep: .rested), history: yesterdayStrong))
        XCTAssertNotEqual(plan2.level, .strong)
    }

    func testStrongWalkYesterdayIsNotHard() {
        let walk = [DoneMovement(date: day(-1), type: .walk, level: .strong)]
        XCTAssertEqual(PlanEngine.makePlan(ctx(.init(energy: 5, sleep: .rested), history: walk)).level, .strong)
    }

    func testNoSameTypeThreeDaysRunning() {
        let history = [DoneMovement(date: day(-1), type: .swim, level: .steady),
                       DoneMovement(date: day(-2), type: .swim, level: .steady)]
        let c = ctx(.init(energy: 2, sleep: .okay, body: [.soreLegs]), history: history)
        XCTAssertFalse(PlanEngine.rankMovements(c, level: .gentle).contains(.swim))
        XCTAssertNotEqual(PlanEngine.makePlan(c).main.type, .swim)
    }

    func testBikramDay() {
        let plan = PlanEngine.makePlan(ctx(.init(energy: 3, sleep: .okay), bikram: true))
        XCTAssertEqual(plan.main.type, .bikram)
        XCTAssertEqual(plan.yogaStyles.first, .restorative)
        XCTAssertTrue(plan.main.allItems.contains { $0.name.lowercased().contains("walk") })
    }

    func testGentleDayStillHasAYes() {
        let plan = PlanEngine.makePlan(ctx(.init(energy: 1, sleep: .tired, body: [.cramps, .achyBack], time: .fifteen)))
        XCTAssertEqual(plan.level, .gentle)
        XCTAssertTrue([.walk, .swim].contains(plan.main.type))
        XCTAssertLessThanOrEqual(plan.main.minutes.upperBound, 20)
    }

    func testRestDayAfterFiveWorkoutsDefaultsToWalk() {
        // Sunday, with five workouts Mon–Fri.
        let sunday = cal.date(byAdding: .day, value: 4, to: wed)!
        let monday = cal.date(byAdding: .day, value: -2, to: wed)!
        let types: [MovementType] = [.strength, .cardio, .bikram, .swim, .strength]
        let history = types.enumerated().map { i, t in
            DoneMovement(date: cal.date(byAdding: .day, value: i, to: monday)!, type: t, level: .steady,
                         strengthTemplate: t == .strength ? .a : nil)
        }
        let c = PlanContext(date: sunday, calendar: cal, checkIn: .init(energy: 4, sleep: .rested), history: history)
        XCTAssertEqual(c.workoutsThisWeek, 5)
        XCTAssertEqual(PlanEngine.makePlan(c).main.type, .walk)
    }

    func testAimsForTwoStrengthSessions() {
        let plan = PlanEngine.makePlan(ctx(.init(energy: 3, sleep: .okay)))
        XCTAssertEqual(plan.main.type, .strength)

        let twoDone = [DoneMovement(date: day(-2), type: .strength, level: .steady, strengthTemplate: .a),
                       DoneMovement(date: day(-1), type: .cardio, level: .steady)]
        // Wednesday: Monday strength only once, so strength still leads.
        XCTAssertEqual(PlanEngine.makePlan(ctx(.init(energy: 3, sleep: .okay), history: twoDone)).main.type, .strength)
    }

    func testStrengthAlternatesAAndB() {
        let lastA = [DoneMovement(date: day(-3), type: .strength, level: .steady, strengthTemplate: .a)]
        let plan = PlanEngine.makePlan(ctx(.init(energy: 3, sleep: .okay), history: lastA))
        XCTAssertEqual(plan.main.type, .strength)
        XCTAssertEqual(plan.main.strengthTemplate, .b)
    }

    func testPreferencesOnlyBreakTies() {
        // Swim and cardio tie on rule score for a steady day after two strength days this week.
        let history = [DoneMovement(date: day(-2), type: .strength, level: .steady, strengthTemplate: .a),
                       DoneMovement(date: day(-1), type: .strength, level: .steady, strengthTemplate: .b)]
        let base = ctx(.init(energy: 3, sleep: .okay), history: history)
        XCTAssertEqual(PlanEngine.rankMovements(base, level: .steady).prefix(2), [.cardio, .swim])
        let preferSwim = ctx(.init(energy: 3, sleep: .okay), history: history, prefs: [.swim: 5])
        XCTAssertEqual(PlanEngine.rankMovements(preferSwim, level: .steady).first, .swim)

        // A huge preference for strength can't beat a gentle day's safety rules.
        let gentle = ctx(.init(energy: 1, sleep: .tired), prefs: [.strength: 100])
        XCTAssertNotEqual(PlanEngine.makePlan(gentle).main.type, .strength)
    }

    // MARK: Swap / gentler / not today

    func testSwapOffersADifferentType() {
        let c = ctx(.init(energy: 3, sleep: .okay))
        let plan = PlanEngine.makePlan(c)
        let swapped = PlanEngine.swap(plan, ctx: c)
        XCTAssertNotEqual(swapped.main.type, plan.main.type)
        XCTAssertEqual(swapped.level, plan.level)
    }

    func testGentlerStepsDownThenShrinksToAWalk() {
        let c = ctx(.init(energy: 4, sleep: .rested))
        let plan = PlanEngine.makePlan(c)
        XCTAssertEqual(plan.level, .strong)
        let g1 = PlanEngine.gentler(plan, ctx: c)
        XCTAssertEqual(g1.level, .steady)
        XCTAssertEqual(g1.main.type, plan.main.type)
        let g2 = PlanEngine.gentler(g1, ctx: c)
        XCTAssertEqual(g2.level, .gentle)
        let g3 = PlanEngine.gentler(g2, ctx: c)
        XCTAssertEqual(g3.main.type, .walk)
        XCTAssertLessThanOrEqual(g3.main.minutes.upperBound, 15)
    }

    func testNotTodayOfferIsKind() {
        let text = PlanEngine.notTodayOffer.lowercased()
        XCTAssertTrue(text.contains("10-minute walk"))
        for banned in ReasonWriter.bannedPhrases { XCTAssertFalse(text.contains(banned)) }
    }

    // MARK: Walk breaks & yoga & reason

    func testWalkBreaksCappedAndZeroOnWeekends() {
        let plan = PlanEngine.makePlan(ctx(.init(energy: 3, sleep: .okay)))
        XCTAssertLessThanOrEqual(plan.walkBreakTarget, PlanEngine.maxWalkNudges)
        var weekend = ctx(.init(energy: 3, sleep: .okay))
        weekend.isWorkday = false
        XCTAssertEqual(PlanEngine.makePlan(weekend).walkBreakTarget, 0)
    }

    func testYogaFitsTheDay() {
        let hips = PlanEngine.makePlan(ctx(.init(energy: 2, sleep: .okay, body: [.tightHips])))
        XCTAssertEqual(hips.yogaStyles.first, .hips)
        let back = PlanEngine.makePlan(ctx(.init(energy: 3, sleep: .okay, body: [.achyBack])))
        XCTAssertEqual(back.yogaStyles.first, .backCare)
    }

    func testReasonIsWarmAndSpecific() {
        let plan = PlanEngine.makePlan(ctx(.init(energy: 2, sleep: .okay, body: [.tightHips])))
        XCTAssertTrue(plan.reason.hasPrefix("Energy's low and your hips feel tight."), plan.reason)
        XCTAssertTrue(plan.reason.contains("tonight?"), plan.reason)
    }

    func testReasonsNeverUseBannedWords() {
        for energy in 1...5 {
            for sleep in SleepFeel.allCases {
                for tag in BodyTag.allCases {
                    for cycleDay in [nil, 2, 8, 25] as [Int?] {
                        let plan = PlanEngine.makePlan(ctx(.init(energy: energy, sleep: sleep, body: [tag], cycleDay: cycleDay)))
                        let text = plan.reason.lowercased()
                        for banned in ReasonWriter.bannedPhrases {
                            XCTAssertFalse(text.contains(banned), "\(banned) in: \(plan.reason)")
                        }
                        XCTAssertLessThan(plan.reason.count, 160, plan.reason)
                    }
                }
            }
        }
    }

    func testEveryCombinationProducesAPlan() {
        for energy in 1...5 {
            for sleep in SleepFeel.allCases {
                for time in TimeAvailable.allCases {
                    for tag in [nil] + BodyTag.allCases.map(Optional.some) {
                        let c = ctx(.init(energy: energy, sleep: sleep, body: tag.map { [$0] } ?? [], time: time))
                        let plan = PlanEngine.makePlan(c)
                        XCTAssertFalse(plan.main.allItems.isEmpty)
                        if plan.main.type == .strength {
                            XCTAssertGreaterThanOrEqual(plan.main.blocks.first { $0.title == "Main moves" }!.items.count, 4)
                        }
                    }
                }
            }
        }
    }
}
