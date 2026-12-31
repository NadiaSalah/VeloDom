"""Public, read-only HTTP contract example for a separate FastAPI server."""

from fastapi import FastAPI

app = FastAPI()


@app.get("/api/products")
def products():
    return [{"id": 1, "name": "Laptop", "price": 900}]
