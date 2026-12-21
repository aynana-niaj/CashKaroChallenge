package expo.modules.siftlens

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Intent
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Hands a gallery image (content:// uri) straight to Google Lens in the Google app.
class SiftLensModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SiftLens")

    Function("searchImage") { uri: String ->
      val activity = appContext.currentActivity ?: return@Function false
      val parsed = Uri.parse(uri)
      val intent = Intent(Intent.ACTION_SEND).apply {
        type = "image/*"
        putExtra(Intent.EXTRA_STREAM, parsed)
        clipData = ClipData.newRawUri("", parsed)
        setPackage("com.google.android.googlequicksearchbox")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      try {
        activity.startActivity(intent)
        true
      } catch (e: ActivityNotFoundException) {
        false
      }
    }
  }
}
