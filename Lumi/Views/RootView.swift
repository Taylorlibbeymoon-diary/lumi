import SwiftUI
import SwiftData

struct RootView: View {
    @Environment(\.modelContext) private var context
    @Environment(\.scenePhase) private var scenePhase
    @State private var showCheckIn = false
    @State private var tab: LumiTab = .today

    enum LumiTab: Hashable { case today, week, insights, library }

    var body: some View {
        TabView(selection: $tab) {
            TodayView(showCheckIn: $showCheckIn)
                .tabItem { Label("Today", systemImage: "sun.max.fill") }
                .tag(LumiTab.today)
            WeekView()
                .tabItem { Label("Week", systemImage: "calendar") }
                .tag(LumiTab.week)
            InsightsView()
                .tabItem { Label("Insights", systemImage: "sparkles") }
                .tag(LumiTab.insights)
            LibraryView()
                .tabItem { Label("Library", systemImage: "books.vertical.fill") }
                .tag(LumiTab.library)
        }
        .fullScreenCover(isPresented: $showCheckIn) {
            CheckInView()
        }
        .onAppear(perform: checkInIfNeeded)
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { checkInIfNeeded() }
        }
    }

    /// Opening the app goes straight to the check-in if she hasn't checked in today.
    private func checkInIfNeeded() {
        if LumiStore(context: context).checkIn() == nil {
            tab = .today
            showCheckIn = true
        }
    }
}
