// swift-tools-version:6.0
import PackageDescription

// LumiCore is pure Swift (Foundation only) so the plan engine can be unit
// tested anywhere, including on Linux, without a simulator.
let package = Package(
    name: "LumiCore",
    platforms: [.iOS(.v18), .macOS(.v14)],
    products: [
        .library(name: "LumiCore", targets: ["LumiCore"])
    ],
    targets: [
        .target(name: "LumiCore"),
        .testTarget(name: "LumiCoreTests", dependencies: ["LumiCore"])
    ],
    swiftLanguageModes: [.v5]
)
