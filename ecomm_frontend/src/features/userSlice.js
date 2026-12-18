import { createSlice } from "@reduxjs/toolkit";

// appApi //that will communicate with redux
//as well as our backend
import appApi from "../services/appApi";

// state.user is the user object from the backend plus the JWT:
// { id, name, email, isAdmin, cart: { items, count, total }, notifications: [...], token }
const initialState = null;

const EMPTY_CART = { items: [], count: 0, total: 0 };

// login/signup answer { token, user }: keep one flat object in the store
const fromAuthResponse = ({ token, user }) => ({ ...user, token: token ?? null });

export const userSlice = createSlice({
    name: "user",
    initialState,
    reducers: {
        //will set user to initialState
        logout: () => initialState,
        //used after Google login: the user loaded from /api/users/me plus the token
        setUser: (_, action) => action.payload,
        //will add notification (received over WebSocket) at the top of the list
        addNotification: (state, action) => {
            if (!state) return;
            state.notifications.unshift(action.payload);
        },
        resetNotifications: (state) => {
            if (!state) return;
            state.notifications.forEach((notification) => {
                notification.read = true;
            });
        },
    },
    //it will match our app api and listen to events
    extraReducers: (builder) => {
        builder.addMatcher(appApi.endpoints.signup.matchFulfilled, (_, { payload }) => fromAuthResponse(payload));
        builder.addMatcher(appApi.endpoints.login.matchFulfilled, (_, { payload }) => fromAuthResponse(payload));
        //every cart endpoint returns the whole cart
        builder.addMatcher(appApi.endpoints.addToCart.matchFulfilled, (state, { payload }) => {
            state.cart = payload;
        });
        builder.addMatcher(appApi.endpoints.updateCartItem.matchFulfilled, (state, { payload }) => {
            state.cart = payload;
        });
        builder.addMatcher(appApi.endpoints.removeFromCart.matchFulfilled, (state, { payload }) => {
            state.cart = payload;
        });
        //a paid order empties the cart on the server, so empty it here too
        builder.addMatcher(appApi.endpoints.confirmOrder.matchFulfilled, (state) => {
            state.cart = EMPTY_CART;
        });
    },
});
//action creators are generated for each reducer functions
export const { logout, setUser, addNotification, resetNotifications } = userSlice.actions;
export default userSlice.reducer;
