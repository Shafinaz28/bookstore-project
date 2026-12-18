import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { apiError } from "../../api/axios";
import { placeOrder } from "../cart/cartSlice";
import { abandonPayment, cancelOrder } from "../orders/ordersSlice";
import { updateOrderStatus } from "../admin/adminSlice";

export const PAGE_SIZES = [8, 12, 24];
export const DEFAULT_PAGE_SIZE = 12;

const MAX_LIMIT = 100; // the API's largest page

// The catalogue (newest first, up to 100 books). Used by the landing page and to build the category list.
export const fetchAllBooks = createAsyncThunk("books/fetchAll", async (_, { rejectWithValue }) => {
  try {
    return (await api.get("/books", { params: { sort: "newest", limit: MAX_LIMIT } })).data.books;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not load books"));
  }
});

// One page of books matching the filters: GET /books?search=&category=&publisher=&minPrice=&maxPrice=&inStock=&sort=&page=&limit=
export const fetchBooks = createAsyncThunk("books/fetchFiltered", async (filters, { rejectWithValue, signal }) => {
  const { search, category, publisher, minPrice, maxPrice, inStock, sort, page, limit } = filters;
  const params = { sort, page, limit };
  if (search) params.search = search;
  if (category) params.category = category;
  if (publisher) params.publisher = publisher;
  if (minPrice) params.minPrice = minPrice;
  if (maxPrice) params.maxPrice = maxPrice;
  if (inStock) params.inStock = true;

  try {
    const { books, pagination } = (await api.get("/books", { params, signal })).data;
    return { items: books, total: pagination.total, page, limit, totalPages: pagination.totalPages };
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not load books"));
  }
});

export const fetchBookById = createAsyncThunk("books/fetchOne", async (id, { rejectWithValue, signal }) => {
  try {
    return (await api.get(`/books/${id}`, { signal })).data.book;
  } catch (err) {
    return rejectWithValue(err.response?.status === 404 ? "Book not found" : apiError(err, "Could not load book"));
  }
});

// Up to 4 books in the same category, then by the same author (the server picks them).
export const fetchRelatedBooks = createAsyncThunk("books/fetchRelated", async (book, { rejectWithValue, signal }) => {
  try {
    return { forId: book.id, items: (await api.get(`/books/${book.id}/related`, { signal })).data.books };
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not load related books"));
  }
});

const initialState = {
  all: { items: [], status: "idle", error: null },
  list: { items: [], total: 0, page: 1, limit: DEFAULT_PAGE_SIZE, totalPages: 1, status: "idle", error: null },
  current: { book: null, status: "idle", error: null },
  related: { forId: null, items: [], status: "idle" },
};

const booksSlice = createSlice({
  name: "books",
  initialState,
  reducers: {
    // Books were added, edited or deleted (admin pages): reload the cached list next time it's shown.
    booksChanged: (state) => { state.all.status = "idle"; },
  },
  extraReducers: (builder) => {
    builder
      // Checkout lowered stock levels.
      .addCase(placeOrder.fulfilled, (state) => { state.all.status = "idle"; })
      .addCase(cancelOrder.fulfilled, (state) => { state.all.status = "idle"; })
      .addCase(abandonPayment.fulfilled, (state) => { state.all.status = "idle"; })
      .addCase(updateOrderStatus.fulfilled, (state, action) => { if (action.payload.status === "cancelled") state.all.status = "idle"; })

      .addCase(fetchAllBooks.pending, (state) => { state.all.status = "loading"; state.all.error = null; })
      .addCase(fetchAllBooks.fulfilled, (state, action) => { state.all.status = "succeeded"; state.all.items = action.payload; })
      .addCase(fetchAllBooks.rejected, (state, action) => { state.all.status = "failed"; state.all.error = action.payload; })

      .addCase(fetchBooks.pending, (state) => { state.list.status = "loading"; state.list.error = null; })
      .addCase(fetchBooks.fulfilled, (state, action) => {
        state.list = { ...state.list, ...action.payload, status: "succeeded" };
      })
      .addCase(fetchBooks.rejected, (state, action) => {
        if (action.meta.aborted) return; // a newer request replaced this one
        state.list.status = "failed";
        state.list.error = action.payload;
      })

      .addCase(fetchBookById.pending, (state) => { state.current = { book: null, status: "loading", error: null }; })
      .addCase(fetchBookById.fulfilled, (state, action) => { state.current = { book: action.payload, status: "succeeded", error: null }; })
      .addCase(fetchBookById.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.current = { book: null, status: "failed", error: action.payload };
      })

      .addCase(fetchRelatedBooks.pending, (state) => { state.related = { forId: null, items: [], status: "loading" }; })
      .addCase(fetchRelatedBooks.fulfilled, (state, action) => { state.related = { ...action.payload, status: "succeeded" }; })
      .addCase(fetchRelatedBooks.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.related = { forId: null, items: [], status: "failed" }; // the shelf just stays hidden
      });
  },
});

// Selectors
export const selectAllBooks = (state) => state.books.all;
export const selectBookList = (state) => state.books.list;
export const selectCurrentBook = (state) => state.books.current;
export const selectRelatedBooks = (state) => state.books.related;

export const { booksChanged } = booksSlice.actions;
export default booksSlice.reducer;
