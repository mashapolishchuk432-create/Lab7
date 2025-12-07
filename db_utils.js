const mongoose = require('mongoose')


const url = `mongodb+srv://mashapolishchuk272_db_user:4AZ8cpSxdnlansw7@cluster0.outsiux.mongodb.net/?appName=Cluster0`

mongoose.set('strictQuery',false)

mongoose.connect(url, {family: 4}).then(r =>
    console.log('Connection was established')
)

const surveySchema = new mongoose.Schema({
    timestamp: Date,
    name: String,
    email: String,
    answers: {
        q1: String,
        q2: String,
        q3: String,
        q4: Array,
        q5: String
    }
})

surveySchema.set('toJSON', {
    transform: (document, returnedObject) => {
        returnedObject.id = returnedObject._id.toString()
        delete returnedObject._id
        delete returnedObject.__v
    }
})

const Survey = mongoose.model('Survey', surveySchema)

module.exports = Survey
