CREATE TABLE users (
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email          text UNIQUE NOT NULL,
    password_hash  text NOT NULL,
    deleted_at     timestamptz
);

CREATE TABLE orders (
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    created_at     timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status         varchar(20) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'dispatched', 'delivered', 'cancelled')),
    total          numeric(10, 2) NOT NULL CHECK (total >= 0),
    user_id        integer NOT NULL REFERENCES users(id)
);

CREATE TABLE carts (
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    created_at     timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id        integer UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE products (
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name           varchar(100) NOT NULL,
    description    text NOT NULL,
    price          numeric(10, 2) NOT NULL CHECK (price >= 0),
    stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0)
);

CREATE TABLE cart_items (
    cart_id        integer REFERENCES carts(id) ON DELETE CASCADE,
    product_id     integer REFERENCES products(id) ON DELETE CASCADE,
    quantity       integer NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 99),
    PRIMARY KEY (cart_id, product_id)
);

CREATE TABLE order_items (
    order_id       integer REFERENCES orders(id) ON DELETE CASCADE,
    product_id     integer REFERENCES products(id),
    quantity       integer NOT NULL CHECK (quantity > 0),
    unit_price     numeric(10, 2) NOT NULL CHECK (unit_price >= 0),
    PRIMARY KEY (order_id, product_id)
);
