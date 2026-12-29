package com.castmatrix.promptify

import android.content.ContentUris
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Reads unredacted EXIF GPS from MediaStore using MediaStore.setRequireOriginal(uri).
 * Android's Photo Picker zeroes GPS bytes in the stream it hands to react-native-image-picker,
 * so when JS EXIF parsing finds no GPS we look up the original MediaStore item (requiring
 * READ_MEDIA_IMAGES + ACCESS_MEDIA_LOCATION) and read its original bytes.
 */
class PhotoExifModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun readOriginalGps(
    uriString: String?,
    fileName: String?,
    fileSize: Double,
    promise: Promise,
  ) {
    try {
      val coords =
        readFromContentUri(uriString)
          ?: lookupMediaStoreGps(fileName, if (fileSize > 0) fileSize.toLong() else null)
      if (coords != null) {
        val map = Arguments.createMap()
        map.putDouble("latitude", coords.first)
        map.putDouble("longitude", coords.second)
        promise.resolve(map)
      } else {
        promise.resolve(null)
      }
    } catch (_: Throwable) {
      promise.resolve(null)
    }
  }

  private fun readFromContentUri(uriString: String?): Pair<Double, Double>? {
    if (uriString.isNullOrBlank() || !uriString.startsWith("content://")) {
      return null
    }
    return readGpsFromUri(Uri.parse(uriString))
  }

  private fun lookupMediaStoreGps(
    fileName: String?,
    fileSize: Long?,
  ): Pair<Double, Double>? {
    val cleanName = fileName?.trim()?.takeIf { it.isNotEmpty() }
    if (cleanName == null && fileSize == null) {
      return null
    }
    val resolver = reactApplicationContext.contentResolver
    val projection = arrayOf(MediaStore.Images.Media._ID)

    // Try exact display name + size first, then display name alone, then size alone.
    val queries = mutableListOf<Pair<String, Array<String>>>()
    if (cleanName != null && fileSize != null) {
      queries.add(
        "${MediaStore.Images.Media.DISPLAY_NAME} = ? AND ${MediaStore.Images.Media.SIZE} = ?" to
          arrayOf(cleanName, fileSize.toString()),
      )
    }
    if (cleanName != null) {
      queries.add("${MediaStore.Images.Media.DISPLAY_NAME} = ?" to arrayOf(cleanName))
    }
    if (fileSize != null) {
      queries.add("${MediaStore.Images.Media.SIZE} = ?" to arrayOf(fileSize.toString()))
    }

    for ((selection, args) in queries) {
      resolver.query(
        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
        projection,
        selection,
        args,
        "${MediaStore.Images.Media.DATE_ADDED} DESC",
      )?.use { cursor ->
        var checked = 0
        while (cursor.moveToNext() && checked < 5) {
          checked++
          val id = cursor.getLong(0)
          val itemUri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
          val coords = readGpsFromUri(itemUri)
          if (coords != null) {
            return coords
          }
        }
      }
    }
    return null
  }

  private fun readGpsFromUri(uri: Uri): Pair<Double, Double>? {
    val target =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        try {
          MediaStore.setRequireOriginal(uri)
        } catch (_: Throwable) {
          uri
        }
      } else {
        uri
      }
    val latLong = FloatArray(2)
    val found =
      try {
        reactApplicationContext.contentResolver.openInputStream(target)?.use { stream ->
          ExifInterface(stream).getLatLong(latLong)
        } ?: false
      } catch (_: Throwable) {
        false
      }
    if (!found) {
      return null
    }
    val lat = latLong[0].toDouble()
    val lon = latLong[1].toDouble()
    if (!lat.isFinite() || !lon.isFinite() || (lat == 0.0 && lon == 0.0)) {
      return null
    }
    return lat to lon
  }

  companion object {
    const val NAME = "PhotoExifModule"
  }
}
