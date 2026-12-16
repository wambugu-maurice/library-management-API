const express = require("express");
const database = require("./config/db");

const app = express();

app.use(express.json());
const validateBookId = require("./middleware/validateBookId");
const validateBookBody = require("./middleware/validateBookBody");
const validateCategory = require("./middleware/validateCategory");
const errorHandler = require("./middleware/errorHandler");

// add a book to the database
app.post("/books", validateBookBody, async (req, res, next) => {
  try {
    const { title, author, isbn, category, available } = req.bookData;
    const [result] = await database.query(
      "INSERT INTO books(title,author,isbn,category,available) VALUES(?,?,?,?,?)",
      [title, author, isbn, category, available],
    );

    res.status(201).json({
      message: "Book added",
      insertionId: result.insertId,
      rows: result.affectedRows,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      error.statusCode = 409;
      error.message = "ISBN already exists";
    }

    next(error);
  }
});

// search by one condition
app.get("/books/search", async (req, res, next) => {
  try {
    const  {term } = req.query;
   
    if (typeof term !== "string" || !term.trim()) {
      const error = new Error("Search term must be a valid non-empty string");
      error.statusCode = 400;
      return next(error);
    }

    const cleanTitle = `%${term.trim()}%`;
    const [result] = await database.query("SELECT * FROM books WHERE title LIKE ?",[cleanTitle]);

    return res.status(200).json(result);

  } catch (error) {
    next(error);
  }
});

// search by two condition AND
app.get("/books/filter",async(req,res,next)=>{
  try {
    const{category,available}=req.query;

    if(typeof category !== "string" || !category.trim()){
      const error = new Error("Category must be a non-empty string")
      error.statusCode = 400;
      return next(error)
    }

    const cleanCategory = category.trim()
    if(available !== "true" && available !== "false"){
      const error = new Error("Available must be true or false")
      error.statusCode = 400;
      return next(error)
    }

    const isAvailable = (available === "true")
    const[result]= await database.query("SELECT * FROM books WHERE category = ? AND available = ?",[cleanCategory,isAvailable])

    return res.status(200).json(result)
    
  } catch (error) {
     return next(error)
    
  }
})

// search by OR
app.get("/books/categories",async(req,res,next)=>{
  try {
    const{first,second}= req.query;
    if(typeof first !== "string" || !first.trim() ||
        typeof second !== "string" || !second.trim()){
          const error = new Error("Category must be a non-empty string")
          error.statusCode = 400
          next(error)
        }
        const cleanFirst = first.trim()
        const cleanSecond = second.trim()

    const[result]= await database.query("SELECT * FROM books WHERE category = ? OR category = ?",[cleanFirst,cleanSecond])
    return res.status(200).json(result)
  } catch (error) {
    next(error)
    
  }
})

// retrive all books
app.get("/books", async (req, res, next) => {
  try {
    const [result] = await database.query("SELECT * FROM books");
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

// get book by id
app.get("/books/:id", validateBookId, async (req, res, next) => {
  try {
    const [result] = await database.query("SELECT * FROM books WHERE id = ?", [
      req.bookId,
    ]);
    if (result.length === 0) {
      const error = new Error("No book was found");
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json(result[0]);
  } catch (error) {
    next(error);
  }
});

// update book category
app.put(
  "/books/:id",
  validateBookId,
  validateCategory,
  async (req, res, next) => {
    try {
      const [result] = await database.query(
        "UPDATE books SET category = ? WHERE id = ?",
        [req.category, req.bookId],
      );

      if (result.affectedRows === 0) {
        const error = new Error("Book not found");
        error.statusCode = 404;
        return next(error);
      }

      return res.status(200).json({
        message: "Book updated",
        rows: result.affectedRows,
      });
    } catch (error) {
      next(error);
    }
  },
);

// delete by id
app.delete("/books/:id", validateBookId, async (req, res, next) => {
  try {
    const [result] = await database.query("DELETE FROM books WHERE id = ?", [
      req.bookId,
    ]);
    if (result.affectedRows === 0) {
      const error = new Error("Book not found");
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({
      message: "Book deleted",
      rows: result.affectedRows,
    });
  } catch (error) {
    next(error);
  }
});

// get by gategory

app.get("/books/category/:category", validateCategory, async (req, res, next) => {
  try {
    const [result] = await database.query(
      "SELECT * FROM books WHERE category = ?",
      [req.category]
    );

    return res.status(200).json(result);

  } catch (error) {
    next(error);
  }
});






app.use(errorHandler);

app.listen(5000, () => {
  console.log("listening at port 5000");
});
