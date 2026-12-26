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
app.get("/books/search",async(req,res,next)=>{
  try {
    const search = req.query.search;
    const category = req.query.category;
    const available = req.query.available?.toLowerCase();

    let sql = "SELECT * FROM books";
    let conditions = [];
    let params = [];

  
    if(search){
      conditions.push("(title LIKE ? OR author LIKE ?)");
      params.push(`%${search}%`,`%${search}%`)
    }

    if(category){
      conditions.push(" category = ? ")
      params.push(category)
    }
    
    if(available !== "true" && available !== "false" && available !== undefined){
      const error = new Error("Available must be either true or false")
      error.statusCode = 400;
      return next(error)
    }

    const isAvailable = (available === "true")

    if(available !== undefined){
      conditions.push(" available = ? ")
      params.push(isAvailable)
    }

    if(conditions.length > 0){
      sql += " WHERE " +  conditions.join(" AND ")

    }

    const[results] = await database.query(sql,params);
    res.status(200).json(results)
    
  } catch (error) {
    next(error)
    
  }
})

// search by two condition AND
app.get("/books/filter", async (req, res, next) => {
  try {
    const { category, available } = req.query;

    if (typeof category !== "string" || !category.trim()) {
      const error = new Error("Category must be a non-empty string");
      error.statusCode = 400;
      return next(error);
    }

    const cleanCategory = category.trim();
    if (available !== "true" && available !== "false") {
      const error = new Error("Available must be true or false");
      error.statusCode = 400;
      return next(error);
    }

    const isAvailable = available === "true";
    const [result] = await database.query(
      "SELECT * FROM books WHERE category = ? AND available = ?",
      [cleanCategory, isAvailable],
    );

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});

// search by OR
app.get("/books/categories", async (req, res, next) => {
  try {
    const { first, second } = req.query;
    if (
      typeof first !== "string" ||
      !first.trim() ||
      typeof second !== "string" ||
      !second.trim()
    ) {
      const error = new Error("Category must be a non-empty string");
      error.statusCode = 400;
      next(error);
    }
    const cleanFirst = first.trim();
    const cleanSecond = second.trim();

    const [result] = await database.query(
      "SELECT * FROM books WHERE category = ? OR category = ?",
      [cleanFirst, cleanSecond],
    );
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

app.get("/books/sort/",async(req,res,next)=>{
 try {
    const orderBy = req.query.sortBy || "title";
    const direction = (req.query.order || "ASC").toUpperCase();

    const allowedSortCollumns = ["title","author","isbn","category"]
    const allowedDirection = ["ASC","DESC"]

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
  
    if(page < 1 || !Number.isInteger(page)){
      const error = new Error("Invalid page number")
      error.statusCode = 400;
      return next(error)
    }

    if(limit < 1 || !Number.isInteger(limit) || limit > 100){
      const error = new Error("Invalid page limit number")
      error.statusCode = 400;
      return next(error)
    }


    if(!allowedSortCollumns.includes(orderBy)){
      const error = new Error("Invalid column to sortBy")
      error.statusCode = 400
      return next(error)
    }

    if(!allowedDirection.includes(direction)){
      const error = new Error("Please choose Desc or ASC")
      error.statusCode = 400;
      return next(error)
    }

    const offset = ( page - 1) * limit
    const [books] = await database.query(`SELECT * FROM books ORDER BY ${orderBy} ${direction} 
                                    LIMIT ? OFFSET ?`,[limit,offset])
    res.status(200).json(books)
  
 } catch (error) {
  next(error)
 }})

// retrive all books


// get book by id
app.patch("/books/:id", validateBookId, async (req, res, next) => {
  try {
    const updateData = req.body || {};
    const fields = Object.keys(updateData);

    const allowedFields = ["title", "author", "isbn", "category", "available"];
    if (fields.length === 0) {
      const error = new Error("Please supply at least one field");
      error.statusCode = 400;
      return next(error);
    }

    if (fields.some((field) => !allowedFields.includes(field))) {
      const error = new Error("One or more fields are not allowed");
      error.statusCode = 400;
      return next(error);
    }

    if (
      "title" in updateData &&
      (typeof updateData.title !== "string" || !updateData.title.trim())
    ) {
      const error = new Error("Title must be a non-empty string");
      error.statusCode = 400;
      return next(error);
    }

    if (
      "author" in updateData &&
      (typeof updateData.author !== "string" || !updateData.author.trim())
    ) {
      const error = new Error("Author must be a non-empty string");
      error.statusCode = 400;
      return next(error);
    }

    if (
      "isbn" in updateData &&
      (typeof updateData.isbn !== "string" || !updateData.isbn.trim())
    ) {
      const error = new Error("Isb must be a non-empty string");
      error.statusCode = 400;
      return next(error);
    }

    if (
      "category" in updateData &&
      (typeof updateData.category !== "string" || !updateData.category.trim())
    ) {
      const error = new Error("Category must be a non-empty string");
      error.statusCode = 400;
      return next(error);
    }

    if (
      "available" in updateData &&
      typeof updateData.available !== "boolean"
    ) {
      const error = new Error("Available must be a valid boolean");
      error.statusCode = 400;
      return next(error);
    }

    const values = Object.values(updateData);
    const setClause = fields.map((field) => `${field} = ?`).join(",");

    const sql = `UPDATE books SET ${setClause} WHERE id = ?`;
    const [result] = await database.query(sql, [...values, req.bookId]);
    if (result.affectedRows === 0) {
      const error = new Error("No book was found");
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({
      message: "Book updated"
    });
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


app.get("/books",async(req,res,next)=>{
  console.time("timer")
  try {
    const sort = req.query.sortBy ?? "title";
    const direction = (req.query.order ?? "ASC").toUpperCase();
    const available = req.query.available;
    const category = req.query.category?.trim().toLowerCase();
    const search = req.query.search?.trim();
    
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    let params = []
    let conditions = []

    const offset = (page - 1) * limit;

    if(!Number.isInteger(page) || page < 1 ){
      const error = new Error("Page number must be a valid positive number")
      error.statusCode = 400;
      return next(error)
    }

   

    if(!Number.isInteger(limit) || limit > 100 || limit < 1){
      const error = new Error("Limit must be an integer between 1 and 100")
      error.statusCode = 400;
      return next(error)
    }


    const allowedSortCollumns = ["title","author","isbn","category","available"]
    const allowedDirection = ["ASC","DESC"]

    const cleanSort = sort?.trim();
    const cleanDiresction = direction?.trim();

    if(!allowedSortCollumns.includes(cleanSort)){
      const error = new Error("Supplied field invalid");
      error.statusCode = 400;
      return next(error)
    }

    if(!allowedDirection.includes(cleanDiresction)){
      const error = new Error("Supplied order direction is invalid");
      error.statusCode = 400;
      return next(error)
    }

    const cleanAvailable = available?.trim().toLowerCase()

    if( cleanAvailable !== undefined &&
       cleanAvailable !== "false" && 
       cleanAvailable !== "true"){
        const error = new Error("Available must be either true or false")
        error.statusCode = 400
        return next(error)
       }
    
    if(category !== undefined && category.length === 0){
      const error = new Error("Category must be a non-empty string")
      error.statusCode = 400;
      return next(error)
    }

    const cleanCategory = category?.trim()
    const isAvailable = (cleanAvailable === "true")

    let sql = "SELECT * FROM books";
    let sqlSort = `ORDER BY ${cleanSort} ${cleanDiresction}`
 

    if(cleanAvailable !== undefined){
      conditions.push(" available = ? ") 
      params.push(isAvailable)
    }

    if(category){
      conditions.push(" category = ? ");
      params.push(cleanCategory)
    }

    if(search){
      conditions.push("( title LIKE ? OR author LIKE ? )")
      params.push(`%${search}%`, `%${search}%`)
    }

    if(conditions.length > 0){
      sql += " WHERE " + conditions.join(" AND ")

    }

    sql += `${sqlSort} LIMIT ? OFFSET ? `

    const [books] = await database.query(sql,[...params,limit,offset]);

    const formatBooks = books.map((book)=>({
      ...book,available: Boolean(book.available)
    }))
     

    res.status(200).json(formatBooks)
  
  } catch (error) {
    next(error)
    
  }
  console.timeEnd("timer")
})

app.use(errorHandler);

app.listen(5000, () => {
  console.log("listening at port 5000");
});
