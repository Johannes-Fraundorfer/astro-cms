// The Astro CMS mark: a white tile with two corner brackets, green top-left and
// dark bottom-right. One source for the favicon, the sign-in page and the
// dashboard top bar, so they can't drift apart.
//
// Geometry follows the logo file: on a 122-unit tile the brackets sit in an
// 86-unit box with an 18-unit margin; each arm is 60% of that box long (51.6)
// and 20% thick (17.2), with corners rounded by 2% (1.72).
export const brandMarkSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 122 122">' +
  '<rect width="122" height="122" fill="#fff"/>' +
  '<g fill="#187795">' +
  '<rect x="18" y="18" width="17.2" height="51.6" rx="1.72"/>' +
  '<rect x="18" y="18" width="51.6" height="17.2" rx="1.72"/>' +
  "</g>" +
  '<g fill="#212738">' +
  '<rect x="52.4" y="86.8" width="51.6" height="17.2" rx="1.72"/>' +
  '<rect x="86.8" y="52.4" width="17.2" height="51.6" rx="1.72"/>' +
  "</g>" +
  "</svg>";

export const brandMarkDataUri = `data:image/svg+xml,${encodeURIComponent(brandMarkSvg)}`;
