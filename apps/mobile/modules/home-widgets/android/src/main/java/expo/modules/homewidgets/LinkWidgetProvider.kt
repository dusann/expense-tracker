package expo.modules.homewidgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

/**
 * A 1×1 home-screen tile that opens one of the app's deep links when tapped. It has no state, so
 * every update draws the same layout with the same tap target.
 */
abstract class LinkWidgetProvider(
  private val layout: Int,
  private val link: String,
  /** Unique per widget so the two PendingIntents never replace each other. */
  private val requestCode: Int,
) : AppWidgetProvider() {
  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(link))
      .setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val pendingIntent = PendingIntent.getActivity(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
    val views = RemoteViews(context.packageName, layout)
    views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)
    appWidgetManager.updateAppWidget(appWidgetIds, views)
  }
}

/** Opens the new-expense sheet. */
class QuickAddWidget : LinkWidgetProvider(R.layout.widget_quick_add, "expensetracker://add", 1)

/** Opens the camera in quick mode, which saves the scanned fiscal receipt on its own. */
class ScanWidget : LinkWidgetProvider(R.layout.widget_scan, "expensetracker://scan?quick=1", 2)
