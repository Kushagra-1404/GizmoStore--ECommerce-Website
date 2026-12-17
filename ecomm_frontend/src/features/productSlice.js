import { createSlice } from "@reduxjs/toolkit";

// appApi
import appApi from "../services/appApi";

const initialState = [];

export const productSlice = createSlice({
    name: "products",
    initialState,
    reducers: {
        //actions that will change our state
        //it will update 'products' = action.payload
        updateProducts: (_, action) => {
            return action.payload;
        },
    },
    //the backend returns only the product that changed, so we update
    //that one item in the list instead of replacing the whole list
    extraReducers: (builder) => {
        //new product goes first (the list is newest first)
        builder.addMatcher(appApi.endpoints.createProduct.matchFulfilled, (state, { payload }) => [payload, ...state]);
        //replace the product that has the same id
        builder.addMatcher(appApi.endpoints.updateProduct.matchFulfilled, (state, { payload }) =>
            state.map((product) => (product.id === payload.id ? payload : product))
        );
        //DELETE returns no body: the id is the argument we called deleteProduct(id) with
        builder.addMatcher(appApi.endpoints.deleteProduct.matchFulfilled, (state, action) =>
            state.filter((product) => product.id !== action.meta.arg.originalArgs)
        );
    },
});

export const { updateProducts } = productSlice.actions;
export default productSlice.reducer;
