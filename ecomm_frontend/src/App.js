import "./App.css";
import "bootstrap/dist/css/bootstrap.min.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navigation from "./components/Navigation";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import { useDispatch, useSelector } from "react-redux";
import NewProduct from "./pages/NewProduct";
import ProductPage from "./pages/ProductPage";
import CategoryPage from "./pages/CategoryPage";
import ScrollToTop from "./components/ScrollToTop";
import CartPage from "./pages/CartPage";
import OrdersPage from "./pages/OrdersPage";
import AdminDashboard from "./pages/AdminDashboard";
import EditProductPage from "./pages/EditProductPage";
import { useEffect } from "react";
import { Client } from "@stomp/stompjs";
import { addNotification } from "./features/userSlice";
import OAuth2RedirectPage from "./pages/OAuth2RedirectPage";

function App() {
  //will use for conditional rendering
  const user = useSelector((state) => state.user);
  const dispatch = useDispatch();

  const token = user?.token;
  const isAdmin = user?.isAdmin;

  //real-time notifications over WebSocket (STOMP), only while logged in with a JWT.
  //The server sends only this user's notifications, so no filtering is needed here.
  useEffect(() => {
    if (!token) return;
    const client = new Client({
      //http://localhost:8080 -> ws://localhost:8080/ws
      brokerURL: process.env.REACT_APP_API_URL.replace(/^http/, "ws") + "/ws",
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
    });
    client.onConnect = () => {
      //"your order was shipped", for this user only
      client.subscribe("/user/queue/notifications", (message) =>
        dispatch(addNotification(JSON.parse(message.body)))
      );
      //"new order", for admins
      if (isAdmin) {
        client.subscribe("/topic/admin/orders", (message) =>
          dispatch(addNotification(JSON.parse(message.body)))
        );
      }
    };
    client.activate();
    //disconnect on logout, or before reconnecting with a new token
    return () => {
      client.deactivate();
    };
  }, [token, isAdmin, dispatch]);

  return (
    <div className="App">
      <BrowserRouter>
        {/* to scroll to top everytime a new page is loaded */}
        <ScrollToTop />
        {/* navbar */}
        <Navigation />
        <Routes>
          <Route index element={<Home />} />
          {!user && (
            <>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
            </>
          )}

          {user && (
            <>
              <Route path="/cart" element={<CartPage />} />
              <Route path="/orders" element={<OrdersPage />} />
            </>
          )}
          {user && user.isAdmin && (
            <>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/new-product" element={<NewProduct />} />
              <Route path="/product/:id/edit" element={<EditProductPage />} />
            </>
          )}
          {/* the backend sends the browser here after Google login */}
          <Route path="/oauth2/redirect" element={<OAuth2RedirectPage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/category/:category" element={<CategoryPage />} />
          {/* if any other route redirect to homepage */}
          <Route path="*" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;

//Redux toolkit is a way to use Redux in our application
