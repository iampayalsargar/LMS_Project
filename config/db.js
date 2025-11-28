const mysql = require('mysql2');    // import mysql library
require('dotenv').config(); //loads sensitive configurations from .env file 

const connection = mysql.createConnection({    
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME
});

connection.connect((err) => {  //.connect method is used to connect the nodejs with mysql  
    if(err) {
        console.log(err);
    }
    else{
        console.log("Connected Successfully to MYSQL Database");
    }
})

module.exports = connection; // make the live database connection object available to all other files 
