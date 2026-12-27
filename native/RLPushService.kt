package app.runelift

import com.google.firebase.messaging.RemoteMessage
import io.capawesome.capacitorjs.plugins.firebase.messaging.MessagingService

/* Messages de Google (FCM). Ceux du serveur de notifications entre amis (« rl » = « ami », sans texte) sont affichés ici, même appli fermée ;
   tout le reste (marchand, raid) passe par le module comme avant. Compilé seulement quand les notifications push sont incluses (patch_android.py, FCM=1). */
class RLPushService : MessagingService() {
    override fun onMessageReceived(m: RemoteMessage) {
        if (m.data["rl"] == "ami") { try { RLBgWorker.friendPush(applicationContext, m.data) } catch (e: Exception) {} } else super.onMessageReceived(m)
    }
}
