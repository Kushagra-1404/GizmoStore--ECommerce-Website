import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "../axios";
import Loading from "../components/Loading";
import SimilarProduct from "../components/SimilarProduct";
import { LinkContainer } from "react-router-bootstrap";
import { useAddToCartMutation } from "../services/appApi";
import ToastMessage from "../components/ToastMessage";


import {
  Container,
  Row,
  Col,
  Badge,
  ButtonGroup,
  Form,
  Button,
} from "react-bootstrap";
import AliceCarousel from "react-alice-carousel"; //to build a carousel
import "react-alice-carousel/lib/alice-carousel.css";


import "./ProductPage.css";

function ProductPage() {
  const { id } = useParams();
  const user = useSelector((state) => state.user);
  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [addToCart, { isSuccess }] = useAddToCartMutation();

  const handleDragStart = (e) => e.preventDefault();
  //fetching product by id from backend
  //using axios to send the get request
  //two requests in parallel: the product and its similar products
  useEffect(() => {
    setProduct(null);
    setNotFound(false);
    Promise.all([
      axios.get(`/api/products/${id}`),
      axios.get(`/api/products/${id}/similar`),
    ])
      .then(([productRes, similarRes]) => {
        setProduct(productRes.data);
        setSimilar(similarRes.data);
      })
      .catch((e) => {
        //the backend answers 404 for an unknown id
        if (e.response?.status === 404) setNotFound(true);
        else console.log(e);
      });
  }, [id]);

  if (notFound) {
    return (
      <Container className="pt-4">
        <h2>Product not found</h2>
      </Container>
    );
  }

  //loading animation when product state is null
  if (!product) {
    return <Loading />;
  }
  //to make responsive 
  //depending on screen size showing different no of
  //similar products in carousel
  const responsive = {
    0: { items: 1 },
    568: { items: 2 },
    1024: { items: 3 },
  };

  const images = product.pictures.map((picture) => (
    <img
      className="product__carousel--image"
      src={picture.url}
      alt={product.name}
      onDragStart={handleDragStart}
    />
  ));

  let similarProducts = [];
  if (similar) {
    similarProducts = similar.map((product, idx) => (
      //to know on which index(idx) in the carousel product
      //is there
      <div className="item" data-value={idx}>
        <SimilarProduct {...product} />
      </div>
    ));
  }

  return (
    <Container className="pt-4" style={{ position: "relative" }}>
      <Row>
        <Col lg={6}>
          <AliceCarousel
            mouseTracking
            items={images}
            controlsStrategy="alternate"
          />
        </Col>
        <Col lg={6} className="pt-4">
          <h1>{product.name}</h1>
          <p>
            <Badge bg="primary">{product.category}</Badge>
          </p>
          <p className="product__price">${product.price}</p>
          <p style={{ textAlign: "justify" }} className="py-3">
            <strong>Description:</strong> {product.description}
          </p>
          {/* showing add to cart to user and not to admin */}
          {user && !user.isAdmin && (
            <ButtonGroup style={{ width: "90%" }}>
              <Form.Select
                size="lg"
                style={{ width: "40%", borderRadius: "0" }}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              >
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
              </Form.Select>
              <Button
                size="lg"
                //only the product and quantity: the server looks up the price
                onClick={() => addToCart({ productId: product.id, quantity })}
              >
                Add to cart
              </Button>
            </ButtonGroup>
          )}
          {/* edit product option if user is admin */}
          {user && user.isAdmin && (
            <LinkContainer to={`/product/${product.id}/edit`}>
              <Button size="lg">Edit Product</Button>
            </LinkContainer>
          )}
          {isSuccess && (
            <ToastMessage
              bg="info"
              title="Added to cart"
              body={`${product.name} is in your cart`}
            />
          )}
        </Col>
      </Row>
      {/* div for similar products */}
      <div className="my-4">
        <h2>Similar Products</h2>
        <div className="d-flex justify-content-center align-items-center flex-wrap">
          <AliceCarousel
            mouseTracking
            items={similarProducts}
            responsive={responsive}
            controlsStrategy="alternate"
          />
        </div>
      </div>
    </Container>
  );
}

export default ProductPage;
