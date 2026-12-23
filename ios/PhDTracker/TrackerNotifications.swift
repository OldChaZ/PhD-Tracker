import Foundation
import UserNotifications

struct DailyReminder: Decodable {
    let area: String
    let time: String
    let skipToday: Bool
    let restDays: [String]?
}

@MainActor
final class TrackerNotifications {
    private let center = UNUserNotificationCenter.current()
    private var updating: Task<Void, Never>?
    var onError: ((String) -> Void)?

    static func localDay(_ date: Date) -> String {
        let components = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", components.year!, components.month!, components.day!)
    }

    func permission(request: Bool) async -> String {
        if request {
            do {
                _ = try await center.requestAuthorization(options: [.alert, .sound])
            } catch {
                onError?("Couldn’t request notifications. Check iPhone Settings.")
            }
        }
        let status = await center.notificationSettings().authorizationStatus
        switch status {
        case .authorized, .provisional, .ephemeral: return "granted"
        case .notDetermined: return "default"
        default: return "denied"
        }
    }

    private func content(_ text: String, _ area: String, sound: Bool = true) -> UNMutableNotificationContent {
        let note = UNMutableNotificationContent()
        note.title = "PhD Tracker"
        note.body = text
        note.userInfo = ["area": area]
        if sound { note.sound = .default }
        return note
    }

    func test() {
        let note = content("Test notification. Your iPhone can receive tracker alerts.", "overview")
        let test = UNNotificationRequest(identifier: "phd-test", content: note, trigger: nil)
        Task {
            do { try await center.add(test) }
            catch { onError?("Couldn’t send a test notification. Check iPhone Settings.") }
        }
    }

    func schedule(daily: [DailyReminder], timer: Double, sound: Bool) {
        // Finish any in-flight add before reconciling newer edits to the schedule.
        let previous = updating
        previous?.cancel()
        updating = Task {
            await previous?.value
            if Task.isCancelled { return }
            let pending = await center.pendingNotificationRequests()
            if Task.isCancelled { return }
            let wanted = requests(daily: daily, timer: timer, sound: sound)
            let oldIDs = Set(pending.map(\.identifier).filter { $0.hasPrefix("phd-") && $0 != "phd-test" })
            let stale = oldIDs.subtracting(wanted.map(\.identifier))
            if !stale.isEmpty { center.removePendingNotificationRequests(withIdentifiers: Array(stale)) }
            var failed = false
            for request in wanted where !oldIDs.contains(request.identifier) {
                if Task.isCancelled { return }
                do { try await center.add(request) }
                catch { failed = true }
            }
            if failed && !Task.isCancelled { onError?("Some notifications couldn’t be scheduled. Check iPhone Settings.") }
        }
    }

    private func requests(daily: [DailyReminder], timer: Double, sound: Bool) -> [UNNotificationRequest] {
        var results = [UNNotificationRequest]()
        let now = Date()
        let seconds = timer / 1000 - now.timeIntervalSince1970
        if seconds > 0 && seconds <= 86400 {
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, seconds), repeats: false)
            let note = content("Your rest timer has finished.", "exercise", sound: sound)
            results.append(UNNotificationRequest(identifier: "phd-timer-\(timer)-\(sound)", content: note, trigger: trigger))
        }

        // Refresh on launch, resume and edits. Individual dates let us skip completed or rest days.
        let calendar = Calendar(identifier: .gregorian)
        let start = calendar.startOfDay(for: now)
        let descriptions = ["reading": "Time to read.", "writing": "Time to write.", "exercise": "Time for your workout."]
        var seen = Set<String>()
        for rule in daily {
            guard let text = descriptions[rule.area], seen.insert(rule.area).inserted else { continue }
            let parts = rule.time.split(separator: ":")
            guard parts.count == 2, let hour = Int(parts[0]), let minute = Int(parts[1]),
                  (0..<24).contains(hour), (0..<60).contains(minute) else { continue }
            for offset in 0..<20 {
                guard !(offset == 0 && rule.skipToday),
                      let day = calendar.date(byAdding: .day, value: offset, to: start),
                      let date = calendar.date(bySettingHour: hour, minute: minute, second: 0, of: day),
                      date > now else { continue }
                let tag = Self.localDay(day)
                if rule.area == "exercise" && rule.restDays?.contains(tag) == true { continue }
                var match = calendar.dateComponents([.year, .month, .day, .hour, .minute], from: date)
                match.calendar = calendar
                let trigger = UNCalendarNotificationTrigger(dateMatching: match, repeats: false)
                let id = "phd-\(rule.area)-\(tag)-\(rule.time)-\(calendar.timeZone.identifier)"
                results.append(UNNotificationRequest(identifier: id, content: content(text, rule.area), trigger: trigger))
            }
        }
        return results
    }
}
