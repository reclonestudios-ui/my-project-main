import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
    id: String, // Client-side ID
    columnId: String,
    content: String,
    description: String,
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        default: 'Medium'
    },
    tags: [String]
});

const columnSchema = new mongoose.Schema({
    id: String, // Client-side ID
    title: String,
    tasks: [taskSchema],
});

const boardSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: String,
    columns: [columnSchema],
}, { timestamps: true });

// Convert _id to id for frontend compatibility if needed, or just use _id
boardSchema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: function (doc, ret) {
        delete ret._id;
    }
});

export default mongoose.model('Board', boardSchema);
