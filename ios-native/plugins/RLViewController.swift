import UIKit
import Capacitor

/* Branche les modules natifs de Runelift (ils vivent dans l'appli, pas dans un paquet npm). Main.storyboard pointe vers cette classe (patch_ios.rb). */
class RLViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(RLHealthPlugin())
        bridge?.registerPluginInstance(RLGpsPlugin())
        bridge?.registerPluginInstance(RLLivePlugin())
        bridge?.registerPluginInstance(RLVoicePlugin())
    }
}
