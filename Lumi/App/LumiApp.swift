import SwiftUI
import SwiftData

@main
struct LumiApp: App {
    let container: ModelContainer

    init() {
        let schema = Schema(LumiSchema.models)
        // Local only for now. iCloud sync (her own CloudKit) can be switched on later
        // with `cloudKitDatabase: .private(...)` once the iCloud capability is added.
        let config = ModelConfiguration(schema: schema, cloudKitDatabase: .none)
        do {
            container = try ModelContainer(for: schema, configurations: config)
        } catch {
            fatalError("Couldn't open Lumi's data store: \(error)")
        }
        LumiStore(context: container.mainContext).seedIfNeeded()
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .fontDesign(.rounded)
                .tint(Theme.coral)
        }
        .modelContainer(container)
    }
}
