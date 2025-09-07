-- Create the auctions table
CREATE TABLE auctions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    bid_end_date DATE NOT NULL
);

-- Create the bids table
CREATE TABLE bids (
    id INT AUTO_INCREMENT PRIMARY KEY,
    auction_id INT,
    bidder VARCHAR(255) NOT NULL,
    amount DECIMAL(20,2) NOT NULL,
    comment TEXT,
    FOREIGN KEY (auction_id) REFERENCES auctions(id)
);

ALTER TABLE bids
    ADD CONSTRAINT fk_auction
    FOREIGN KEY (auction_id)
    REFERENCES auctions(id)
    ON DELETE CASCADE;

