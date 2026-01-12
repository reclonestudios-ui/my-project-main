import express from 'express';
import Board from '../models/Board.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// Get all boards
router.get('/', verifyToken, async (req, res) => {
    try {
        const boards = await Board.find({ userId: req.user.id });
        res.status(200).json(boards);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create board
router.post('/', verifyToken, async (req, res) => {
    try {
        const { title, columns } = req.body;
        const newBoard = new Board({
            userId: req.user.id,
            title,
            columns: columns || []
        });
        const savedBoard = await newBoard.save();
        res.status(201).json(savedBoard);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update board (title, columns, tasks)
router.put('/:id', verifyToken, async (req, res) => {
    try {
        const { title, columns } = req.body;
        const updatedBoard = await Board.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.id },
            { title, columns },
            { new: true }
        );
        if (!updatedBoard) return res.status(404).json({ message: 'Board not found' });
        res.status(200).json(updatedBoard);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete board
router.delete('/:id', verifyToken, async (req, res) => {
    try {
        const deletedBoard = await Board.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
        if (!deletedBoard) return res.status(404).json({ message: 'Board not found' });
        res.status(200).json({ message: 'Board deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
