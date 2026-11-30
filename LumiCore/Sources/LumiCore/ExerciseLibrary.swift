import Foundation

public enum Equipment: String, CaseIterable, Codable, Sendable {
    case dumbbell, cable, ankleStrap, bodyweight

    public var label: String {
        switch self {
        case .dumbbell: "Dumbbells"
        case .cable: "Cable"
        case .ankleStrap: "Cable + ankle strap"
        case .bodyweight: "Bodyweight"
        }
    }
}

public enum MuscleGroup: String, CaseIterable, Codable, Sendable {
    case lowerBody, glutes, upperPush, upperPull, shoulders, core, mobility

    public var label: String {
        switch self {
        case .lowerBody: "Legs"
        case .glutes: "Glutes"
        case .upperPush: "Push"
        case .upperPull: "Pull"
        case .shoulders: "Shoulders"
        case .core: "Core"
        case .mobility: "Mobility"
        }
    }

    public var isLowerBody: Bool { self == .lowerBody || self == .glutes }
}

/// How much a move loads each protected joint: 0 none, 1 some, 2 a lot.
public struct JointLoad: Codable, Hashable, Sendable {
    public var lowBack: Int
    public var knees: Int
    public var shouldersNeck: Int

    public init(back: Int = 0, knees: Int = 0, shoulders: Int = 0) {
        self.lowBack = back
        self.knees = knees
        self.shouldersNeck = shoulders
    }

    public subscript(joint: Joint) -> Int {
        switch joint {
        case .lowBack: lowBack
        case .knees: knees
        case .shouldersNeck: shouldersNeck
        }
    }

    public var max: Int { Swift.max(lowBack, knees, shouldersNeck) }
}

public struct ExerciseInfo: Identifiable, Codable, Hashable, Sendable {
    public var id: String
    public var name: String
    public var equipment: Equipment
    public var muscle: MuscleGroup
    public var load: JointLoad
    public var cues: String
    /// id of an easier move that trains the same area. nil only for the gentlest moves.
    public var gentlerSwapID: String?
    /// Uses dumbbells, so progression can step up weight.
    public var usesWeight: Bool
    public var isUnilateral: Bool

    public init(_ id: String, _ name: String, _ equipment: Equipment, _ muscle: MuscleGroup,
                load: JointLoad = JointLoad(), cues: String, swap: String? = nil,
                usesWeight: Bool? = nil, unilateral: Bool = false) {
        self.id = id
        self.name = name
        self.equipment = equipment
        self.muscle = muscle
        self.load = load
        self.cues = cues
        self.gentlerSwapID = swap
        self.usesWeight = usesWeight ?? (equipment != .bodyweight)
        self.isUnilateral = unilateral
    }
}

/// The seeded library: dumbbells to 35 lb, a basic cable station, her ankle straps, and bodyweight.
public enum ExerciseLibrary {
    public static let all: [ExerciseInfo] = [
        // Lower body / glutes
        .init("glute-bridge", "Glute bridge", .bodyweight, .glutes,
              cues: "Feet hip-width, press through heels, ribs down, squeeze at the top."),
        .init("db-hip-thrust", "Dumbbell hip thrust", .dumbbell, .glutes, load: .init(back: 1),
              cues: "Shoulders on the bench, chin tucked, drive hips up and pause.", swap: "glute-bridge"),
        .init("single-leg-bridge", "Single-leg glute bridge", .bodyweight, .glutes, load: .init(back: 1),
              cues: "Hips level, slow on the way down.", swap: "glute-bridge", unilateral: true),
        .init("cable-kickback", "Cable glute kickback", .ankleStrap, .glutes,
              cues: "Ankle strap on, soft standing knee, kick back without arching.", swap: "glute-bridge", unilateral: true),
        .init("cable-abduction", "Cable hip abduction", .ankleStrap, .glutes,
              cues: "Stand tall, lift the leg out to the side, slow return.", swap: "side-lying-leg-lift", unilateral: true),
        .init("side-lying-leg-lift", "Side-lying leg lift", .bodyweight, .glutes,
              cues: "Hips stacked, toes forward, lift with control."),
        .init("cable-pull-through", "Cable pull-through (light)", .cable, .glutes, load: .init(back: 1),
              cues: "Hinge at the hips, soft knees, stand tall by squeezing glutes.", swap: "glute-bridge"),
        .init("box-squat", "Box squat", .dumbbell, .lowerBody, load: .init(back: 1, knees: 1),
              cues: "Sit back to the box at a comfy depth, chest proud, stand through heels.", swap: "glute-bridge"),
        .init("goblet-squat", "Goblet squat", .dumbbell, .lowerBody, load: .init(back: 1, knees: 2),
              cues: "Hold the bell at your chest, knees track over toes.", swap: "box-squat"),
        .init("low-step-up", "Low step-up", .dumbbell, .lowerBody, load: .init(knees: 1),
              cues: "Low step, whole foot on it, drive through the heel.", swap: "glute-bridge", unilateral: true),
        .init("db-rdl", "Dumbbell Romanian deadlift", .dumbbell, .lowerBody, load: .init(back: 2),
              cues: "Bells close to legs, hinge until hamstrings stretch, flat back.", swap: "cable-pull-through"),
        .init("reverse-lunge", "Reverse lunge", .dumbbell, .lowerBody, load: .init(knees: 2),
              cues: "Step back softly, front shin vertical.", swap: "low-step-up", unilateral: true),
        .init("wall-sit", "Wall sit", .bodyweight, .lowerBody, load: .init(knees: 1),
              cues: "Back flat on the wall, sit only as low as feels good.", swap: "glute-bridge", usesWeight: false),

        // Pull
        .init("chest-supported-row", "Chest-supported dumbbell row", .dumbbell, .upperPull,
              cues: "Chest on an incline bench, pull elbows toward hips."),
        .init("cable-row", "Seated cable row", .cable, .upperPull, load: .init(back: 1),
              cues: "Sit tall, shoulders down and back, pull to your belly.", swap: "chest-supported-row"),
        .init("single-arm-cable-row", "Single-arm cable row", .cable, .upperPull, load: .init(back: 1),
              cues: "Stagger stance, rotate slightly, elbow to hip.", swap: "chest-supported-row", unilateral: true),
        .init("lat-pulldown-bar", "Cable lat pulldown", .cable, .upperPull, load: .init(shoulders: 1),
              cues: "Bar to upper chest, lead with elbows, no swinging.", swap: "straight-arm-pulldown"),
        .init("straight-arm-pulldown", "Straight-arm pulldown", .cable, .upperPull,
              cues: "Soft elbows, sweep the bar to your thighs, ribs down."),
        .init("face-pull", "Cable face pull", .cable, .shoulders,
              cues: "Rope or handles to eye level, elbows high, squeeze shoulder blades."),
        .init("bent-over-row", "Bent-over dumbbell row", .dumbbell, .upperPull, load: .init(back: 2),
              cues: "Hinge, flat back, row to hips.", swap: "chest-supported-row"),
        .init("reverse-fly", "Incline reverse fly", .dumbbell, .shoulders,
              cues: "Chest on the bench, light bells, open the arms wide.", swap: "face-pull"),

        // Push
        .init("incline-db-press", "Incline dumbbell press", .dumbbell, .upperPush, load: .init(shoulders: 1),
              cues: "Low incline, wrists stacked, press up and slightly in.", swap: "floor-press"),
        .init("floor-press", "Dumbbell floor press", .dumbbell, .upperPush,
              cues: "Lie on the floor, elbows at 45°, press up."),
        .init("cable-chest-press", "Standing cable chest press", .cable, .upperPush, load: .init(shoulders: 1),
              cues: "Split stance, press forward, ribs down.", swap: "floor-press"),
        .init("incline-pushup", "Incline push-up", .bodyweight, .upperPush, load: .init(shoulders: 1),
              cues: "Hands on a bench, body in one line.", swap: "floor-press"),
        .init("db-overhead-press", "Dumbbell overhead press", .dumbbell, .shoulders, load: .init(back: 1, shoulders: 2),
              cues: "Seated, light weight, press without arching.", swap: "landmine-style-press"),
        .init("landmine-style-press", "Half-kneeling single-arm press", .dumbbell, .shoulders, load: .init(shoulders: 1),
              cues: "Press up and slightly forward, core tight.", swap: "lateral-raise", unilateral: true),
        .init("lateral-raise", "Light lateral raise", .dumbbell, .shoulders,
              cues: "Light bells, lift to shoulder height, thumbs slightly up."),
        .init("upright-row", "Upright row", .dumbbell, .shoulders, load: .init(shoulders: 2),
              cues: "Avoid unless she marks it as fine.", swap: "lateral-raise"),
        .init("triceps-pushdown", "Cable triceps pushdown", .cable, .upperPush,
              cues: "Elbows pinned, push down, slow up."),
        .init("db-curl", "Dumbbell curl", .dumbbell, .upperPull,
              cues: "Elbows by your sides, curl and lower slowly."),
        .init("cable-curl", "Cable curl", .cable, .upperPull,
              cues: "Bar or handles, smooth all the way up and down."),

        // Core
        .init("dead-bug", "Dead bug", .bodyweight, .core,
              cues: "Low back gently pressed down, opposite arm and leg reach."),
        .init("bird-dog", "Bird dog", .bodyweight, .core,
              cues: "Hands under shoulders, reach long, keep hips level."),
        .init("pallof-press", "Cable Pallof press", .cable, .core,
              cues: "Side-on to the cable, press out and resist the twist.", swap: "dead-bug"),
        .init("side-plank-knees", "Side plank from knees", .bodyweight, .core, load: .init(shoulders: 1),
              cues: "Elbow under shoulder, hips lifted.", swap: "dead-bug"),
        .init("forearm-plank", "Forearm plank", .bodyweight, .core, load: .init(back: 1, shoulders: 1),
              cues: "Squeeze glutes, long line from head to heels.", swap: "dead-bug"),
        .init("cable-woodchop", "Cable woodchop (light)", .cable, .core, load: .init(back: 1),
              cues: "Rotate through the upper back, hips quiet.", swap: "pallof-press"),

        // Mobility (warm-up, cool-down, gentle days)
        .init("cat-cow", "Cat-cow", .bodyweight, .mobility, cues: "Slow breath, move one vertebra at a time."),
        .init("hip-flexor-stretch", "Half-kneeling hip flexor stretch", .bodyweight, .mobility,
              cues: "Tuck the tailbone, gentle lean forward, breathe."),
        .init("thread-the-needle", "Thread the needle", .bodyweight, .mobility,
              cues: "From all fours, slide one arm under, rest the shoulder down."),
        .init("figure-four", "Figure-four hip stretch", .bodyweight, .mobility,
              cues: "On your back, ankle over knee, draw the legs in."),
        .init("band-pull-apart", "Cable band pull-apart (very light)", .cable, .mobility,
              cues: "Arms long, open wide, shoulders away from ears."),
        .init("childs-pose", "Child's pose", .bodyweight, .mobility,
              cues: "Knees wide, arms long, let your breath widen your back."),
        .init("supine-twist", "Supine twist", .bodyweight, .mobility,
              cues: "Knees to one side, shoulders heavy, look the other way."),
    ]

    public static func byID(_ id: String) -> ExerciseInfo? { index[id] }

    private static let index: [String: ExerciseInfo] =
        Dictionary(uniqueKeysWithValues: all.map { ($0.id, $0) })
}
