export const sonicBoomStore = {
    name: "Sonic Boom",
    baseUrl: "https://www.sonicboommusic.com/search?type=product&q=",
    disableJavaScript: true,
    selectors: {
        // A titled grid is the fallback collection shown when there are no search results.
        productUrl: "#ResultsList > div:not(:has(> .main-collection-grid__title)) product-card a[ref='productCardLink']",
        productImg: ".product-media img",
        productPrice: ".price",
        productAvailability: "button[data-testid='standalone-add-to-cart'] .add-to-cart-text__content",
    },
    transform: (result) => ({
        ...result,
        availability: result.availability === "Add to cart" ? "In stock" : result.availability,
    }),
};
