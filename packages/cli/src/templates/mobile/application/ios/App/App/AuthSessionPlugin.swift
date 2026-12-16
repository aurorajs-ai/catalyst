import AuthenticationServices
import Capacitor
import Network

/// Opens the system browser session for the sign-in and the sign-out, and resolves with the URL
/// the browser came back with.
///
/// - `https` return address: `ASWebAuthenticationSession` with an `https` callback, which the
///   operating system matches against the associated domain (iOS 17.4 or later).
/// - Loopback `http` return address (local development): a listener on 127.0.0.1 receives the
///   callback while the session is open, then the session is closed. The simulator shares the
///   network of the Mac, so no domain and no Apple team are needed. Debug builds only: a release
///   build has no listener to attack.
@objc(AuthSessionPlugin)
public class AuthSessionPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "AuthSessionPlugin"
    public let jsName = "AuthSession"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise)
    ]

    private var session: ASWebAuthenticationSession?
    private var call: CAPPluginCall?
#if DEBUG
    private var listener: NWListener?
#endif

    @objc func open(_ call: CAPPluginCall) {
        guard let urlString = call.getString("url"), let url = URL(string: urlString),
              let returnString = call.getString("returnAddress"), let returnAddress = URL(string: returnString),
              let host = returnAddress.host else {
            call.reject("url and returnAddress are required")
            return
        }
        DispatchQueue.main.async {
            self.finish(callbackUrl: nil)
            self.call = call
            if returnAddress.scheme == "https" {
                self.start(url, callback: .https(host: host, path: returnAddress.path))
            } else {
                self.startLoopback(url, returnAddress: returnAddress)
            }
        }
    }

    private func start(_ url: URL, callback: ASWebAuthenticationSession.Callback) {
        let session = ASWebAuthenticationSession(url: url, callback: callback) { [weak self] result, error in
            guard let self, self.call != nil else { return }
            if let result {
                self.finish(callbackUrl: result.absoluteString)
            } else if let error = error as? ASWebAuthenticationSessionError, error.code == .canceledLogin {
                self.finish(callbackUrl: nil)
            } else {
                self.fail(error?.localizedDescription ?? "The browser session failed")
            }
        }
        session.presentationContextProvider = self
        self.session = session
        if !session.start() { fail("The browser session could not start") }
    }

    private func startLoopback(_ url: URL, returnAddress: URL) {
#if DEBUG
        guard let port = returnAddress.port, let nwPort = NWEndpoint.Port(rawValue: UInt16(port)) else {
            fail("A loopback return address needs a port")
            return
        }
        let parameters = NWParameters.tcp
        parameters.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: nwPort)
        parameters.allowLocalEndpointReuse = true
        guard let listener = try? NWListener(using: parameters) else {
            fail("The loopback listener could not start")
            return
        }
        listener.newConnectionHandler = { [weak self] connection in
            connection.start(queue: .main)
            connection.receive(minimumIncompleteLength: 1, maximumLength: 8192) { data, _, _, _ in
                let requestLine = String(decoding: data ?? Data(), as: UTF8.self)
                    .split(separator: "\r\n").first.map(String.init) ?? ""
                let target = requestLine.split(separator: " ").dropFirst().first.map(String.init) ?? ""
                let page = "<html><body>Return to the application.</body></html>"
                let response = "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: \(page.utf8.count)\r\nConnection: close\r\n\r\n\(page)"
                connection.send(content: response.data(using: .utf8), completion: .contentProcessed { _ in connection.cancel() })
                // Only the registered path counts; anything else the browser asks for is ignored
                guard let callback = URL(string: target, relativeTo: returnAddress)?.absoluteURL,
                      callback.path == returnAddress.path else { return }
                self?.finish(callbackUrl: callback.absoluteString)
            }
        }
        listener.start(queue: .main)
        self.listener = listener
        // The callback scheme is never used: the listener ends the session when the callback arrives
        start(url, callback: .customScheme("aurora-loopback-unused"))
#else
        fail("A loopback return address is only available in debug builds")
#endif
    }

    private func fail(_ message: String) {
        let pending = call
        teardown()
        pending?.reject(message)
    }

    /// Resolves the pending call once and closes whatever is still open; `nil` means cancelled.
    private func finish(callbackUrl: String?) {
        guard let pending = call else { teardown(); return }
        teardown()
        pending.resolve(["callbackUrl": callbackUrl ?? NSNull()])
    }

    private func teardown() {
        call = nil
        session?.cancel()
        session = nil
#if DEBUG
        listener?.cancel()
        listener = nil
#endif
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes
            .compactMap { ($0 as? UIWindowScene)?.keyWindow }
            .first ?? ASPresentationAnchor()
    }
}
