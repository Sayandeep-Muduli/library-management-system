from datetime import date
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


# ==========================================
# Author Schemas
# ==========================================
class AuthorBase(BaseModel):
    AuthorName: str = Field(..., min_length=1, max_length=200)
    Phone: Optional[str] = None
    DateOfBirth: Optional[str] = None


class AuthorCreate(AuthorBase):
    pass


class AuthorUpdate(AuthorBase):
    pass


class AuthorSummary(BaseModel):
    AuthorID: int
    AuthorName: str


class AuthorResponse(AuthorBase):
    AuthorID: int
    book_count: int = 0
    model_config = ConfigDict(from_attributes=True)


class AuthorDetailResponse(AuthorResponse):
    books: List["BookSummary"] = []


# ==========================================
# Publisher Schemas
# ==========================================
class PublisherBase(BaseModel):
    PublisherName: str = Field(..., min_length=1, max_length=200)
    Address: Optional[str] = None
    Phone: Optional[str] = None
    Email: Optional[str] = None


class PublisherCreate(PublisherBase):
    pass


class PublisherUpdate(PublisherBase):
    pass


class PublisherResponse(PublisherBase):
    PublisherID: int
    book_count: int = 0
    model_config = ConfigDict(from_attributes=True)


class PublisherDetailResponse(PublisherResponse):
    books: List["BookSummary"] = []


# ==========================================
# Category Schemas
# ==========================================
class CategoryBase(BaseModel):
    CategoryName: str = Field(..., min_length=1, max_length=100)
    Description: Optional[str] = None


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(CategoryBase):
    pass


class CategoryResponse(CategoryBase):
    CategoryID: int
    book_count: int = 0
    model_config = ConfigDict(from_attributes=True)


class CategoryDetailResponse(CategoryResponse):
    books: List["BookSummary"] = []


# ==========================================
# Book Copy Schemas
# ==========================================
CopyStatus = Literal["Available", "Loaned", "Maintenance"]


class CopyBase(BaseModel):
    Barcode: Optional[str] = None
    Status: CopyStatus = "Available"


class CopyCreate(CopyBase):
    BookID: int


class CopyStatusUpdate(BaseModel):
    Status: CopyStatus


class CopyResponse(CopyBase):
    BookID: int
    CopyID: int
    BookTitle: Optional[str] = None
    ISBN: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


# ==========================================
# Book Schemas
# ==========================================
class BookSummary(BaseModel):
    BookID: int
    Title: str
    ISBN: Optional[str] = None
    PublicationYear: Optional[int] = None


class BookBase(BaseModel):
    Title: str = Field(..., min_length=1, max_length=255)
    ISBN: Optional[str] = None
    Language: Optional[str] = "English"
    PublicationYear: Optional[int] = None
    Edition: Optional[str] = None
    PublisherID: Optional[int] = None
    CategoryID: Optional[int] = None


class BookCreate(BookBase):
    author_ids: List[int] = Field(default_factory=list)
    initial_copies: int = Field(default=0, ge=0, le=100)


class BookUpdate(BookBase):
    author_ids: Optional[List[int]] = None


class BookResponse(BookBase):
    BookID: int
    PublisherName: Optional[str] = None
    CategoryName: Optional[str] = None
    authors: List[AuthorSummary] = []
    total_copies: int = 0
    available_copies: int = 0
    model_config = ConfigDict(from_attributes=True)


class BookDetailResponse(BookResponse):
    copies: List[CopyResponse] = []
    reservation_count: int = 0


# ==========================================
# Member Schemas
# ==========================================
class MemberBase(BaseModel):
    Name: str = Field(..., min_length=1, max_length=200)
    Email: Optional[str] = None
    Phone: Optional[str] = None
    Address: Optional[str] = None


class MemberCreate(MemberBase):
    pass


class MemberUpdate(MemberBase):
    pass


class MemberResponse(MemberBase):
    MemberID: int
    active_loans_count: int = 0
    unpaid_fines_amount: float = 0.0
    model_config = ConfigDict(from_attributes=True)


class MemberDetailResponse(MemberResponse):
    active_loans: List["LoanResponse"] = []
    loan_history: List["LoanResponse"] = []
    reservations: List["ReservationResponse"] = []
    unpaid_fines: List["FineResponse"] = []


# ==========================================
# Librarian Schemas
# ==========================================
class LibrarianBase(BaseModel):
    Name: str = Field(..., min_length=1, max_length=200)
    Email: Optional[str] = None
    Phone: Optional[str] = None


class LibrarianCreate(LibrarianBase):
    pass


class LibrarianUpdate(LibrarianBase):
    pass


class LibrarianResponse(LibrarianBase):
    LibrarianID: int
    loans_issued_count: int = 0
    model_config = ConfigDict(from_attributes=True)


class LibrarianDetailResponse(LibrarianResponse):
    recent_issued_loans: List["LoanResponse"] = []


# ==========================================
# Loan Schemas
# ==========================================
class LoanCreate(BaseModel):
    MemberID: int
    BookID: int
    CopyID: int
    LibrarianID: int
    DueDate: str = Field(..., description="ISO Date string YYYY-MM-DD")
    IssueDate: Optional[str] = Field(None, description="ISO Date string YYYY-MM-DD; defaults to today")


class LoanReturnRequest(BaseModel):
    ReturnDate: Optional[str] = Field(None, description="ISO Date string YYYY-MM-DD; defaults to today")


class LoanResponse(BaseModel):
    LoanID: int
    IssueDate: str
    DueDate: str
    ReturnDate: Optional[str] = None
    MemberID: int
    MemberName: Optional[str] = None
    BookID: int
    BookTitle: Optional[str] = None
    CopyID: int
    Barcode: Optional[str] = None
    LibrarianID: int
    LibrarianName: Optional[str] = None
    is_overdue: bool = False
    is_active: bool = True
    fine_amount: Optional[float] = None
    fine_paid: Optional[bool] = None
    model_config = ConfigDict(from_attributes=True)


# ==========================================
# Reservation Schemas
# ==========================================
class ReservationCreate(BaseModel):
    MemberID: int
    BookID: int


class ReservationResponse(BaseModel):
    MemberID: int
    MemberName: str
    MemberEmail: Optional[str] = None
    BookID: int
    BookTitle: str
    ISBN: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


# ==========================================
# Fine Schemas
# ==========================================
class FineCreate(BaseModel):
    LoanID: int
    Amount: float = Field(..., ge=0.0)
    FineDate: Optional[str] = Field(None, description="ISO Date string YYYY-MM-DD; defaults to today")


class FinePayRequest(BaseModel):
    PaymentDate: Optional[str] = Field(None, description="ISO Date string YYYY-MM-DD; defaults to today")


class FineResponse(BaseModel):
    FineID: int
    Amount: float
    FineDate: str
    PaymentDate: Optional[str] = None
    LoanID: int
    is_paid: bool = False
    MemberID: Optional[int] = None
    MemberName: Optional[str] = None
    BookID: Optional[int] = None
    BookTitle: Optional[str] = None
    CopyID: Optional[int] = None
    DueDate: Optional[str] = None
    ReturnDate: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


# ==========================================
# Dashboard Schemas
# ==========================================
class DashboardStats(BaseModel):
    total_books: int
    total_copies: int
    available_copies: int
    loaned_copies: int
    maintenance_copies: int
    total_members: int
    total_authors: int
    active_loans: int
    overdue_loans: int
    total_fines: int
    unpaid_fines_count: int
    unpaid_fines_amount: float
    recent_loans: List[LoanResponse] = []
    overdue_loans_list: List[LoanResponse] = []
