
function validateBookBody(req,res,next){
    const {title,author,isbn,category,available} = req.body || {};

        if( typeof title !== "string" || !title.trim() ||
            typeof author !== "string" || !author.trim() ||
            typeof isbn   !==  "string" || !isbn.trim() ||
            typeof category !== "string" || !category.trim()){
                return res.status(400).json({
                    message: "All fields must be non-empty strings"
                })}
        if(typeof available !== "boolean"){
            return res.status(400).json({
                message: "Available must be True or False"
            })
        }

        const cleanTitle = title.trim()
        const cleanAuthor = author.trim()
        const cleanIsbn = isbn.trim()
        const cleanCategory = category.trim()

        req.bookData = {
            title: cleanTitle,
            author: cleanAuthor,
            isbn: cleanIsbn,
            category: cleanCategory,
            available: available
        }

        next()
}

module.exports = validateBookBody