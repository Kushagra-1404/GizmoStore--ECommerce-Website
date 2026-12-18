import React, { useEffect, useState } from "react";
import { Alert, Badge, Button, Modal, Table } from "react-bootstrap";
import axios from "../axios";
import Loading from "./Loading";
import Pagination from "./Pagination";
import { itemCount, statusBadge } from "../orderStatus";


function OrdersAdminPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [orderToShow, setOrderToShow] = useState(null);

  const handleClose = () => setOrderToShow(null);

  //marking an order as shipped; the server notifies its owner
  //and answers with the updated order, which replaces the old one in the list
  function markShipped(orderId) {
    setError("");
    axios
      .patch(`/api/orders/${orderId}/status`, { status: "SHIPPED" })
      .then(({ data }) =>
        setOrders((prev) => prev.map((order) => (order.id === data.id ? data : order)))
      )
      .catch((e) => setError(e.response?.data?.detail || "Could not update the order"));
  }

  //getting all orders of all users from backend using axios
  useEffect(() => {
    setLoading(true);
    axios
      .get("/api/orders")
      .then(({ data }) => {
        setLoading(false);
        setOrders(data);
      })
      .catch((e) => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <Loading />;
  }

  if (orders.length === 0) {
    return <h1 className="text-center pt-4">No orders yet</h1>;
  }

//   to display details of each order
  function TableRow(order) {
    const { id, owner, total, status, address, country } = order;
    const badge = statusBadge(status);
    return (
        <tr>
            <td>{id}</td>
            <td>{owner?.name}</td>
            {/* total count of products in that order*/}
            <td>{itemCount(order)}</td>
            {/* total price of products in that order */}
            <td>${total}</td>
            <td>{address}{country ? `, ${country}` : ""}</td>
            <td>
                {/* the backend decides which status changes are allowed */}
                {status === "PENDING" || status === "PAID" ? (
                    <>
                        <Badge bg={badge.bg} className="me-2">{badge.label}</Badge>
                        <Button size="sm" onClick={() => markShipped(id)}>
                            Mark as shipped
                        </Button>
                    </>
                ) : (
                    <Badge bg={badge.bg}>{badge.label}</Badge>
                )}
            </td>
            <td>
                <span style={{ cursor: "pointer" }} onClick={() => setOrderToShow(order)}>
                    View order <i className="fa fa-eye"></i>
                </span>
            </td>
        </tr>
    );
  }
  return (
    <>
      {error && <Alert variant="danger">{error}</Alert>}
      <Table responsive striped bordered hover>
        <thead>
          <tr>
            <th>#</th>
            <th>Client Name</th>
            <th>Items</th>
            <th>Order Total</th>
            <th>Address</th>
            <th>Status</th>
            <th>&nbsp;</th>
          </tr>
        </thead>
        <tbody>
        <Pagination data={orders} RenderComponent={TableRow} pageLimit={1} dataLimit={10} tablePagination={true} />
        </tbody>
      </Table>

    {/* to show the items of an order (sent by the backend with each order) */}
      <Modal show={orderToShow !== null} onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>Order details</Modal.Title>
        </Modal.Header>
        {orderToShow?.items.map((item) => (
          <div key={item.productId} className="order-details__container d-flex justify-content-around py-2">
            <img
              src={item.image}
              alt={item.name}
              style={{ maxWidth: 100, height: 100, objectFit: "cover" }}
            />
            <p>
              <span>{item.quantity} x </span> {item.name}
            </p>
            <p>Price: ${item.subtotal}</p>
          </div>
        ))}
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default OrdersAdminPage;
