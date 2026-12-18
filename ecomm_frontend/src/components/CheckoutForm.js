import { CardElement, useElements, useStripe } from "@stripe/react-stripe-js";
import React, { useState } from "react";
import { Alert, Button, Col, Form, Row } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useConfirmOrderMutation, useCreateOrderMutation } from "../services/appApi";

function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();
  const user = useSelector((state) => state.user);
  const navigate = useNavigate();
  const [alertMessage, setAlertMessage] = useState("");
  const [createOrder] = useCreateOrderMutation();
  const [confirmOrder, { isSuccess }] = useConfirmOrderMutation();
  const [country, setCountry] = useState("");
  const [address, setAddress] = useState("");
  const [paying, setPaying] = useState(false);

  // The server owns the money: it builds the order from the cart saved in the
  // database and computes the amount. The browser never sends prices or totals.
  async function handlePay(e) {
    e.preventDefault();
    if (!stripe || !elements || user.cart.count <= 0) return;
    setPaying(true);
    setAlertMessage("");

    try {
      // 1. the server creates a PENDING order and a Stripe PaymentIntent for its total
      const { orderId, clientSecret } = await createOrder({ address, country }).unwrap();

      // before Day 10 the backend has no Stripe yet: the order is placed without paying
      if (!clientSecret) {
        navigate("/orders", { state: { message: "Order placed (payments are not set up yet)" } });
        return;
      }

      // 2. Stripe charges the card, straight from the browser to Stripe
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
        },
      });
      if (error) {
        // card declined, wrong number, ...
        setAlertMessage(error.message);
        return;
      }

      // 3. the server asks Stripe whether the payment succeeded, marks the order PAID
      //    and empties the cart (userSlice empties the cart here too).
      //    The cart page hides this form once the cart is empty, so the
      //    result message is shown on the orders page instead.
      await confirmOrder(orderId).unwrap();
      navigate("/orders", { state: { message: `Payment ${paymentIntent.status}. Thank you for your order!` } });
    } catch (err) {
      console.error("Error processing payment:", err);
      setAlertMessage(err?.data?.detail || "Error processing payment. Please try again.");
    } finally {
      setPaying(false);
    }
  }
  return (
    <Col className="cart-payment-container">
      <Form onSubmit={handlePay}>
        <Row>
          {alertMessage && <Alert>{alertMessage}</Alert>}
          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>First Name</Form.Label>
              <Form.Control
                type="text"
                placeholder="First Name"
                value={user.name}
                disabled
              />
            </Form.Group>
          </Col>
          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>Email</Form.Label>
              <Form.Control
                type="text"
                placeholder="Email"
                value={user.email}
                disabled
              />
            </Form.Group>
          </Col>
        </Row>
        <Row>
          <Col md={7}>
            <Form.Group className="mb-3">
              <Form.Label>Address</Form.Label>
              <Form.Control
                type="text"
                placeholder="Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </Form.Group>
          </Col>
          <Col md={5}>
            <Form.Group className="mb-3">
              <Form.Label>Country</Form.Label>
              <Form.Control
                type="text"
                placeholder="Country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                required
              />
            </Form.Group>
          </Col>
        </Row>
        <label htmlFor="card-element">Card</label>
        {/* to get form for credit/debit card details //g
          //getting from react-stripe-js */}
        <CardElement id="card-element" />
        <Button
          className="mt-3"
          type="submit"
          disabled={user.cart.count <= 0 || paying || isSuccess}
        >
          {paying ? "Processing..." : "Pay"}
        </Button>
      </Form>
    </Col>
  );
}

export default CheckoutForm;
