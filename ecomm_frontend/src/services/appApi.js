import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// Every request carries who the user is:
//  - from Day 8 on: "Authorization: Bearer <JWT>" (the token comes from login/signup)
//  - before Day 8 (no token yet): a temporary "X-User-Id" header, so the cart and
//    orders can be tested on Days 4-7. It stops being sent as soon as a token exists.
const rawBaseQuery = fetchBaseQuery({
    baseUrl: process.env.REACT_APP_API_URL,
    prepareHeaders: (headers, { getState }) => {
        const user = getState().user;
        if (user?.token) headers.set("Authorization", `Bearer ${user.token}`);
        else if (user?.id) headers.set("X-User-Id", String(user.id));
        return headers;
    },
});

// If the backend answers 401 (token missing or expired), log the user out.
// Login/signup are excluded: there a 401 just means "wrong email or password".
const baseQuery = async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);
    const url = typeof args === "string" ? args : args.url;
    if (result.error?.status === 401 && !url.startsWith("/api/auth/")) {
        api.dispatch({ type: "user/logout" });
    }
    return result;
};

// create the api
export const appApi = createApi({
    reducerPath: "appApi",
    baseQuery,
    //requests will go on baseUrl + url
    //endpoints - to define the actions that we will be performed at that url
    endpoints: (builder) => ({
        // ---------- auth: both return { token, user } ----------
        signup: builder.mutation({
            query: (user) => ({
                url: "/api/auth/signup",
                method: "POST",
                body: user, // { name, email, password }
            }),
        }),

        login: builder.mutation({
            query: (user) => ({
                url: "/api/auth/login",
                method: "POST",
                body: user, // { email, password }
            }),
        }),

        // ---------- products ----------
        // creating product -> 201 with the created product
        // body: { name, description, price, category, pictures: [{ url, publicId }] }
        createProduct: builder.mutation({
            query: (product) => ({
                url: "/api/products",
                body: product,
                method: "POST",
            }),
        }),

        // deleting product -> 204 (no body); productSlice removes it by id
        deleteProduct: builder.mutation({
            query: (id) => ({
                url: `/api/products/${id}`,
                method: "DELETE",
            }),
        }),

        // updating product (PUT replaces every field) -> the updated product
        updateProduct: builder.mutation({
            query: ({ id, ...product }) => ({
                url: `/api/products/${id}`,
                body: product,
                method: "PUT",
            }),
        }),

        // ---------- cart: every call returns the cart { items, count, total } ----------
        addToCart: builder.mutation({
            query: ({ productId, quantity = 1 }) => ({
                url: "/api/cart/items",
                body: { productId, quantity },
                method: "POST",
            }),
        }),

        // set the quantity of a product already in the cart
        updateCartItem: builder.mutation({
            query: ({ productId, quantity }) => ({
                url: `/api/cart/items/${productId}`,
                body: { quantity },
                method: "PATCH",
            }),
        }),

        removeFromCart: builder.mutation({
            query: (productId) => ({
                url: `/api/cart/items/${productId}`,
                method: "DELETE",
            }),
        }),

        // ---------- orders ----------
        // creates a PENDING order from the cart saved on the server
        // -> 201 { orderId, clientSecret } (clientSecret is null until Stripe is added on Day 10)
        createOrder: builder.mutation({
            query: (body) => ({
                url: "/api/orders",
                method: "POST",
                body, // { address, country }
            }),
        }),

        // after Stripe charged the card: the server checks the payment,
        // marks the order PAID and empties the cart -> the order
        confirmOrder: builder.mutation({
            query: (orderId) => ({
                url: `/api/orders/${orderId}/confirm`,
                method: "POST",
            }),
        }),
    }),
});

//creating hooks for each endpoint
export const {
    useSignupMutation,
    useLoginMutation,
    useCreateProductMutation,
    useAddToCartMutation,
    useUpdateCartItemMutation,
    useRemoveFromCartMutation,
    useCreateOrderMutation,
    useConfirmOrderMutation,
    useDeleteProductMutation,
    useUpdateProductMutation,
} = appApi;

export default appApi;
