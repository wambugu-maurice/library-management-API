
function validateCategory(req,res,next){
    const category = req.body?.category || req.params?.category;
        if(typeof category !== "string" || !category.trim()){
           return res.status(400).json({
                message: "Category must be a non-empty string"
            })
        }
        
        const cleanCategory = category.trim()
    req.category = cleanCategory
    
    next()
}
module.exports = validateCategory