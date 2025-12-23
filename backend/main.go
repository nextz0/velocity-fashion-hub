package main

import (
	"fashion-backend/database"
	"net/http"
	"github.com/gin-gonic/gin"
)

type OrderRequest struct {
	ItemID       int    `json:"item_id"`
	CustomerTier string `json:"customer_tier"`
}

func main() {
	db := database.ConnectDB()
	defer db.Close()

	r := gin.Default()
	// --- : CORS Config ---
	r.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*") 
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	// Get all items
	r.GET("/items", func(c *gin.Context) {
		rows, err := db.Query("SELECT id, name, stock, price FROM items")
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		defer rows.Close()

		var items []gin.H
		for rows.Next() {
			var id, stock int
			var name string
			var price float64
			rows.Scan(&id, &name, &stock, &price)
			items = append(items, gin.H{"id": id, "name": name, "stock": stock, "price": price})
		}
		c.JSON(http.StatusOK, items)
	})

	// Place order with transaction to prevent over-demand
	r.POST("/orders", func(c *gin.Context) {
		var req OrderRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
			return
		}

		tx, err := db.Begin()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not start transaction"})
			return
		}

		// Lock row and check stock
		var currentStock int
		err = tx.QueryRow("SELECT stock FROM items WHERE id = $1 FOR UPDATE", req.ItemID).Scan(&currentStock)
		if err != nil {
			tx.Rollback()
			c.JSON(http.StatusNotFound, gin.H{"error": "Item not found"})
			return
		}

		if currentStock <= 0 {
			tx.Rollback()
			c.JSON(http.StatusBadRequest, gin.H{"message": "Sold Out! No stock left."})
			return
		}

		_, err = tx.Exec("UPDATE items SET stock = stock - 1 WHERE id = $1", req.ItemID)
		if err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update stock"})
			return
		}

		_, err = tx.Exec("INSERT INTO orders (item_id, customer_tier) VALUES ($1, $2)", req.ItemID, req.CustomerTier)
		if err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create order"})
			return
		}

		if err := tx.Commit(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"message": "Order placed successfully!"})
	})

	r.Run(":8080")
}
