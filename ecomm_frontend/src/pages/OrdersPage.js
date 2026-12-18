import React, { useEffect, useState } from "react";
import { Alert, Badge, Container, Table } from "react-bootstrap";
import { useLocation } from "react-router-dom";
import axios from "../axios";
import Loading from "../components/Loading";
import "./OrdersPage.css";
import Pagination from "../components/Pagination";
import { itemCount, statusBadge } from "../orderStatus";


function OrdersPage() {
  //message passed by the checkout ("Payment succeeded...")
  const message = useLocation().state?.message;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  //getting the logged-in user's orders (the server knows the user from the token)
  useEffect(() => {
    setLoading(true);
    axios
      .get("/api/orders/me")
      .then(({ data }) => {
        setLoading(false);
        setOrders(data);
      })
      .catch((e) => {
        setLoading(false);
        console.log(e);
      });
  }, []);

  if (loading) {
    return <Loading />;
  }

  if (orders.length === 0) {
    return (
      <Container>
        {message && <Alert variant="success" className="mt-3">{message}</Alert>}
        <h1 className="text-center pt-3">No orders yet</h1>
      </Container>
    );
  }

  //   to display details of each order
  function TableRow(order) {
    const { id, status, total, createdAt } = order;
    const badge = statusBadge(status);
    return (
        <tr>
            <td>{id}</td>
              <td>
                <Badge bg={badge.bg} text="white">
                  {badge.label}
                </Badge>
              </td>
              <td>{new Date(createdAt).toLocaleDateString()}</td>
              <td>{itemCount(order)}</td>
              <td>${total}</td>
        </tr>
    );
  }
  return (
    <Container>
      {message && <Alert variant="success" className="mt-3">{message}</Alert>}
      <h1 className="text-center">Your orders</h1>
      <Table responsive striped bordered hover>
        <thead>
          <tr>
            <th>#</th>
            <th>Status</th>
            <th>Date</th>
            <th>Items</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <Pagination data={orders} RenderComponent={TableRow} pageLimit={1} dataLimit={10} tablePagination={true} />
        </tbody>
      </Table>
    </Container>
  );
}

export default OrdersPage;
