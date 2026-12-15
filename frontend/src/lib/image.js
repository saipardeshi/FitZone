/**
 * Shrinks a phone photo before upload: longest side 1568 px, JPEG ~85%.
 * Faster uploads, and it stays under the backend's 3.75 MB image limit. Falls back to the original file.
 */
export async function shrinkImage(file, maxSide = 1568, quality = 0.85) {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const smallEnough = scale === 1 && file.size < 3_000_000 && /^image\/(jpeg|png|webp)$/.test(file.type)
    if (smallEnough) {
      bitmap.close()
      return file
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    return blob ? new File([blob], 'meal.jpg', { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}
