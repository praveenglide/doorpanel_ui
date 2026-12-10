export function resize(baseUrl, imageUrl, size = 'thumbnail') {
  if (!baseUrl || imageUrl.indexOf('http') === -1) {
    return imageUrl
  }

  return `${baseUrl}/image/res/${size}/src/${imageUrl}`;
}
