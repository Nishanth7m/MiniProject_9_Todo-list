// src/App.js

import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// A custom hook to get initial state from localStorage or use an empty array
const useLocalStorage = (key, initialValue) => {
  // Use useState's function form to get the value only once
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  // A wrapper for setStoredValue that also updates localStorage
  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
};

// --- Component: TodoForm ---
function TodoForm({ addTodo }) {
  // useState to manage the input field's value
  const [input, setInput] = useState('');
  
  // useRef to get a reference to the input DOM element
  const inputRef = useRef(null);

  // useEffect to focus the input element when the component mounts
  useEffect(() => {
    inputRef.current.focus();
  }, []); // Empty dependency array means this runs only once on mount

  const handleSubmit = (e) => {
    e.preventDefault(); // Prevent form submission from reloading the page
    if (input.trim()) { // Check if input is not just empty spaces
      addTodo(input);
      setInput(''); // Clear the input field after adding
    }
  };

  return (
    <form className="todo-form" onSubmit={handleSubmit}>
      <input
        type="text"
        className="todo-input"
        placeholder="Add a new task..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
        ref={inputRef} // Assign the ref to the input element
      />
      <button type="submit" className="todo-button">Add</button>
    </form>
  );
}

// --- Component: TodoFilter ---
function TodoFilter({ currentFilter, setFilter }) {
  return (
    <div className="todo-filter-container">
      <button
        className={`filter-btn ${currentFilter === 'all' ? 'active' : ''}`}
        onClick={() => setFilter('all')}
      >
        All
      </button>
      <button
        className={`filter-btn ${currentFilter === 'completed' ? 'active' : ''}`}
        onClick={() => setFilter('completed')}
      >
        Completed
      </button>
      <button
        className={`filter-btn ${currentFilter === 'incomplete' ? 'active' : ''}`}
        onClick={() => setFilter('incomplete')}
      >
        Incomplete
      </button>
    </div>
  );
}

// --- Component: TodoItem ---
function TodoItem({ todo, toggleComplete, deleteTodo, editTodo }) {
  // useState to manage the editing state for this specific item
  const [isEditing, setIsEditing] = useState(false);
  
  // useState to manage the text in the edit input field
  const [editText, setEditText] = useState(todo.text);
  
  // useRef for the edit input to focus it when edit mode is toggled
  const editInputRef = useRef(null);
  
  // useEffect to focus the input when isEditing becomes true
  useEffect(() => {
    if (isEditing) {
      editInputRef.current.focus();
    }
  }, [isEditing]); // Runs every time isEditing changes

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = () => {
    if (editText.trim()) {
      editTodo(todo.id, editText);
      setIsEditing(false);
    }
  };
  
  const handleCancel = () => {
    setIsEditing(false);
    setEditText(todo.text); // Reset edit text to original task text
  }

  // Handle saving on 'Enter' key press
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  return (
    <li className={`todo-item ${todo.completed ? 'completed' : ''}`}>
      {isEditing ? (
        // === EDITING VIEW ===
        <div className="edit-form">
          <input
            type="text"
            className="edit-input"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={handleKeyDown}
            ref={editInputRef}
          />
          <button onClick={handleSave} className="btn-save">Save</button>
          <button onClick={handleCancel} className="btn-cancel">Cancel</button>
        </div>
      ) : (
        // === DEFAULT VIEW ===
        <div className="view-mode">
          <input
            type="checkbox"
            checked={todo.completed}
            onChange={() => toggleComplete(todo.id)}
          />
          <span onDoubleClick={handleEdit} title="Double-click to edit">
            {todo.text}
          </span>
          <div className="item-buttons">
            <button onClick={handleEdit} className="btn-edit">Edit</button>
            <button onClick={() => deleteTodo(todo.id)} className="btn-delete">Delete</button>
          </div>
        </div>
      )}
    </li>
  );
}

// --- Component: TodoList ---
function TodoList({ todos, toggleComplete, deleteTodo, editTodo }) {
  if (todos.length === 0) {
    return <p className="empty-message">No tasks to show.</p>;
  }

  return (
    <ul className="todo-list">
      {todos.map(todo => (
        <TodoItem
          key={todo.id}
          todo={todo}
          toggleComplete={toggleComplete}
          deleteTodo={deleteTodo}
          editTodo={editTodo}
        />
      ))}
    </ul>
  );
}

// --- MAIN APP COMPONENT ---
function App() {
  // === STATE MANAGEMENT ===
  const [todos, setTodos] = useLocalStorage('todos', []);
  const [filter, setFilter] = useState('all');

  // === TASK MANAGEMENT FUNCTIONS ===

  // Add a new todo
  const addTodo = (text) => {
    const newTodo = {
      id: Date.now(), // Simple unique ID
      text: text,
      completed: false,
    };
    setTodos(prevTodos => [newTodo, ...prevTodos]);
  };

  // Toggle a todo's completion status
  const toggleComplete = (id) => {
    setTodos(prevTodos =>
      prevTodos.map(todo =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  // Delete a todo
  const deleteTodo = (id) => {
    setTodos(prevTodos => prevTodos.filter(todo => todo.id !== id));
  };

  // Edit a todo's text
  const editTodo = (id, newText) => {
    setTodos(prevTodos =>
      prevTodos.map(todo =>
        todo.id === id ? { ...todo, text: newText } : todo
      )
    );
  };

  // === FILTERING LOGIC ===
  const getFilteredTodos = () => {
    switch (filter) {
      case 'completed':
        return todos.filter(todo => todo.completed);
      case 'incomplete':
        return todos.filter(todo => !todo.completed);
      default:
        return todos;
    }
  };

  const filteredTodos = getFilteredTodos();

  return (
    <div className="app-container">
      <header>
        <h1>React Todo List</h1>
      </header>
      <main>
        {/* Component for adding new tasks */}
        <TodoForm addTodo={addTodo} />
        
        {/* Component for filtering tasks */}
        <TodoFilter currentFilter={filter} setFilter={setFilter} />
        
        {/* Component for displaying the list of tasks */}
        <TodoList
          todos={filteredTodos}
          toggleComplete={toggleComplete}
          deleteTodo={deleteTodo}
          editTodo={editTodo}
        />
      </main>
    </div>
  );
}

export default App;