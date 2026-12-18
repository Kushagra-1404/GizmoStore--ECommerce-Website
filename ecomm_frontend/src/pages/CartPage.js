import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import React from "react";
import { useSelector } from "react-redux";
import { Alert, Col, Container, Row, Table } from "react-bootstrap";
import { useUpdateCartItemMutation, useRemoveFromCartMutation } from "../services/appApi";
import CheckoutForm from "../components/CheckoutForm";

import "./CartPage.css";

//publishable key (Stripe dashboard -> Developers -> API keys), set in .env
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

function CartPage() {
  const user = useSelector((state) => state.user);
  //the cart comes from the backend with everything needed to show it:
  //{ items: [{ productId, name, price, image, quantity, subtotal }], count, total }
  const items = user.cart?.items || [];
  const [updateCartItem, { isLoading: isUpdating }] = useUpdateCartItemMutation();
  const [removeFromCart, { isLoading: isRemoving }] = useRemoveFromCartMutation();
  const isLoading = isUpdating || isRemoving;

  function handleIncrease(item) {
    updateCartItem({ productId: item.productId, quantity: item.quantity + 1 });
  }

  function handleDecrease(item) {
    if (item.quantity === 1) removeFromCart(item.productId);
    else updateCartItem({ productId: item.productId, quantity: item.quantity - 1 });
  }

  return (
    <Container style={{ minHeight: "95vh" }} className="cart-container">
      <Row>
        <Col>
          <h1 className="pt-2 h3">Shopping cart</h1>
          {items.length === 0 ? (
            <Alert variant="info">
              Shopping cart is empty. Add products to your cart
            </Alert>
          ) : (
            <Elements stripe={stripePromise}>
              <CheckoutForm />
            </Elements>
          )}
        </Col>
        {items.length > 0 && (
          <Col md={5}>
            <>
              <Table responsive="sm" className="cart-table">
                <thead>
                  <tr>
                    {/* non breaking space */}
                    <th>&nbsp;</th>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Quantity</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {/* loop through cart items */}
                  {items.map((item) => (
                    <tr key={item.productId}>
                      <td>&nbsp;</td>
                      {/* icon to remove product from cart */}
                      <td>
                        {!isLoading && (
                          <i
                            className="fa fa-times"
                            style={{ marginRight: 10, cursor: "pointer" }}
                            onClick={() => removeFromCart(item.productId)}
                          ></i>
                        )}
                        <img
                          src={item.image}
                          alt={item.name}
                          style={{
                            width: 100,
                            height: 100,
                            objectFit: "cover",
                          }}
                        />
                        <div>{item.name}</div>
                      </td>
                      <td>${item.price}</td>
                      <td>
                        <span className="quantity-indicator">
                          {/* icon to decrease quantity */}
                          <i
                            className="fa fa-minus-circle"
                            onClick={() => !isLoading && handleDecrease(item)}
                          ></i>
                          {/* product quantity in cart */}
                          <span>{item.quantity}</span>
                          {/* icon to increase quantity */}
                          <i
                            className="fa fa-plus-circle"
                            onClick={() => !isLoading && handleIncrease(item)}
                          ></i>
                        </span>
                      </td>
                      <td>${item.subtotal}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <div>
                <h3 className="h4 pt-4">Total: ${user.cart.total}</h3>
              </div>
            </>
          </Col>
        )}
      </Row>
    </Container>
  );
}

export default CartPage;
