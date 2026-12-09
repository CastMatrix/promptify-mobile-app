package com.castmatrix.promptify

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews
import android.appwidget.AppWidgetProvider

class PromptifyWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray,
  ) {
    for (appWidgetId in appWidgetIds) {
      updateWidget(context, appWidgetManager, appWidgetId)
    }
  }

  companion object {
    const val PREFS = "promptify_widget"

    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids =
        manager.getAppWidgetIds(
          ComponentName(context, PromptifyWidgetProvider::class.java),
        )
      for (id in ids) {
        updateWidget(context, manager, id)
      }
    }

    fun updateWidget(
      context: Context,
      manager: AppWidgetManager,
      appWidgetId: Int,
    ) {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val dark = prefs.getBoolean("dark", false)
      val title = prefs.getString("title", "Promptify") ?: "Promptify"
      val mood = prefs.getString("mood", "Open the app to fill this widget")
        ?: "Open the app to fill this widget"
      val flight = prefs.getString("flight", "") ?: ""
      val detail = prefs.getString("detail", "") ?: ""
      val ink = if (dark) 0xFFFAF7F2.toInt() else 0xFF2C2420.toInt()
      val muted = if (dark) 0xFFC4B5FD.toInt() else 0xFF71717A.toInt()
      val views = RemoteViews(context.packageName, R.layout.promptify_widget)
      views.setInt(
        R.id.widget_root,
        "setBackgroundResource",
        if (dark) R.drawable.widget_background_dark else R.drawable.widget_background_light,
      )
      views.setTextViewText(R.id.widget_title, title)
      views.setTextColor(R.id.widget_title, ink)
      views.setTextViewText(R.id.widget_mood, mood)
      views.setTextColor(R.id.widget_mood, ink)
      views.setTextViewText(R.id.widget_flight, flight)
      views.setViewVisibility(
        R.id.widget_flight,
        if (flight.isEmpty()) View.GONE else View.VISIBLE,
      )
      views.setTextViewText(R.id.widget_detail, detail)
      views.setTextColor(R.id.widget_detail, muted)
      views.setViewVisibility(
        R.id.widget_detail,
        if (detail.isEmpty()) View.GONE else View.VISIBLE,
      )
      val open = Intent(context, MainActivity::class.java)
      val pending =
        PendingIntent.getActivity(
          context,
          0,
          open,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
      views.setOnClickPendingIntent(R.id.widget_root, pending)
      manager.updateAppWidget(appWidgetId, views)
    }
  }
}
