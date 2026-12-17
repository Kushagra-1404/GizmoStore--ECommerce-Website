import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// create the api

export const appApi = createApi({
    reducerPath: "appApi",
    
    baseQuery: fetchBaseQuery({ baseUrl: process.env.REACT_APP_API_URL }),
    //requests will go on baseUrl + url
    //endpoints - to define the actions that we will be performed at that url
    endpoints: (builder) => ({
        //mutation since we are changing things in our database
        signup: builder.mutation({
            query: (user) => ({
                url: "/users/signup",
                method: "POST",
                body: user,
            }),
        }),

        login: builder.mutation({
            query: (user) => ({
                url: "/users/login",
                method: "POST",
                body: user,
            }),
        }),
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

        // add to cart
        addToCart: builder.mutation({
            query: (cartInfo) => ({
                url: "/products/add-to-cart",
                body: cartInfo,
                method: "POST",
            }),
        }),
        // remove from cart
        removeFromCart: builder.mutation({
            query: (body) => ({
                url: "/products/remove-from-cart",
                body,
                method: "POST",
            }),
        }),

        // increase cart
        increaseCartProduct: builder.mutation({
            query: (body) => ({
                url: "/products/increase-cart",
                body,
                method: "POST",
            }),
        }),

        // decrease cart
        decreaseCartProduct: builder.mutation({
            query: (body) => ({
                url: "/products/decrease-cart",
                body,
                method: "POST",
            }),
        }),
        // create order
        createOrder: builder.mutation({
            query: (body) => ({
                url: "/orders",
                method: "POST",
                body,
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
    useRemoveFromCartMutation,
    useIncreaseCartProductMutation,
    useDecreaseCartProductMutation,
    useCreateOrderMutation,
    useDeleteProductMutation,
    useUpdateProductMutation,
} = appApi;

export default appApi;
