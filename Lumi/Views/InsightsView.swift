import SwiftUI
import SwiftData

/// Feel patterns, strength progress and monthly moments arrive in phase 9.
/// Until there's enough data to be honest, this stays a gentle placeholder.
struct InsightsView: View {
    @Query private var checkIns: [CheckIn]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    VStack(alignment: .leading, spacing: 10) {
                        Image(systemName: "sparkles").font(.largeTitle).foregroundStyle(Theme.gold)
                        Text("Lumi is getting to know you").font(.title3.bold())
                        Text("Patterns appear once there's enough to be honest about, usually after a few weeks of check-ins. No scores, no grades: just friendly observations.")
                            .foregroundStyle(Theme.inkSoft)
                        if !checkIns.isEmpty {
                            Text("\(checkIns.count) check-in\(checkIns.count == 1 ? "" : "s") so far. Thank you for sharing how you feel.")
                                .font(.subheadline).foregroundStyle(Theme.inkSoft)
                        }
                    }
                    .lumiCard()
                }
                .padding(20)
                .foregroundStyle(Theme.ink)
            }
            .lumiBackground()
            .navigationTitle("Insights")
        }
    }
}
