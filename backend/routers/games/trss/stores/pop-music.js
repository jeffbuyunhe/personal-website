export const popMusicStore = {
    name: "Pop Music",
    baseUrl: "https://www.pop-music.ca/search/?q=",
    disableJavaScript: true,
    selectors: {
        productUrl: ".product .info a",
        productImg: ".product-img img",
        productPrice: ".price",
        productAvailability: ".availability span",
    },
};
