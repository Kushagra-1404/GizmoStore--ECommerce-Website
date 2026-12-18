import React, { useEffect } from "react";
import { Table, Button } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import axios from "../axios";
import { updateProducts } from "../features/productSlice";
import { Link } from "react-router-dom";
import { useDeleteProductMutation } from "../services/appApi";
import Pagination from "./Pagination";
import "./DashboardProducts.css";

function DashboardProducts() {
  const products = useSelector((state) => state.products);
  const dispatch = useDispatch();

  //load the products here too, so the page works after a refresh
  useEffect(() => {
    axios.get("/api/products").then(({ data }) => dispatch(updateProducts(data)));
  }, [dispatch]);

  // removing the product
  const [deleteProduct, { isLoading }] = useDeleteProductMutation();
  //function for removing the product
  //(Day 8: the backend checks the JWT for the ADMIN role instead of trusting a user id)
  function handleDeleteProduct(id) {
    if (window.confirm("Are you sure?")) deleteProduct(id);
  }

  ///to render details of each product in a table row
  function TableRow({ pictures, id, name, price }) {
    return (
      <tr>
        <td>
          <img src={pictures[0].url} alt={name} className="dashboard-product-preview" />
        </td>
        <td>{id}</td>
        <td>{name}</td>
        <td>{price}</td>
        <td>
          <Button
            onClick={() => handleDeleteProduct(id)}
            disabled={isLoading}
          >
            Delete
          </Button>
          <Link to={`/product/${id}/edit`} className="btn btn-warning">
            Edit
          </Link>
        </td>
      </tr>
    );
  }
  return (
    <Table striped bordered hover responsive>
      <thead>
        <tr>
          <th></th>
          <th>Product ID</th>
          <th>Product Name</th>
          <th>Product Price</th>
        </tr>
      </thead>
      <tbody>    
        <Pagination
          data={products}
          RenderComponent={TableRow}
          pageLimit={1}
          dataLimit={5} // to render 5 products on each page
          tablePagination={true}
        />
      </tbody>
    </Table>
  );
}

export default DashboardProducts;
