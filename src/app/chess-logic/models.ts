import { BookService } from "../services/book.service";
import { FENConverter } from "./FENConverter";
import { Piece } from "./pieces/piece";

export enum Color {
    White,
    Black
}

export enum UpdateType {
    Title,
    Description,
    Tags,
    NavToLectureHome
}

export type Coords = {
    x: number;
    y: number;
}

export enum FENChar {
    WhitePawn = "P",
    WhiteKnight = "N",
    WhiteBishop = "B",
    WhiteRook = "R",
    WhiteQueen = "Q",
    WhiteKing = "K",
    BlackPawn = "p",
    BlackKnight = "n",
    BlackBishop = "b",
    BlackRook = "r",
    BlackQueen = "q",
    BlackKing = "k"
}

export const pieceImagePaths: Readonly<Record<FENChar, string>> = {
    [FENChar.WhitePawn]: "assets/pieces/white pawn.svg",
    [FENChar.WhiteKnight]: "assets/pieces/white knight.svg",
    [FENChar.WhiteBishop]: "assets/pieces/white bishop.svg",
    [FENChar.WhiteRook]: "assets/pieces/white rook.svg",
    [FENChar.WhiteQueen]: "assets/pieces/white queen.svg",
    [FENChar.WhiteKing]: "assets/pieces/white king.svg",
    [FENChar.BlackPawn]: "assets/pieces/black pawn.svg",
    [FENChar.BlackKnight]: "assets/pieces/black knight.svg",
    [FENChar.BlackBishop]: "assets/pieces/black bishop.svg",
    [FENChar.BlackRook]: "assets/pieces/black rook.svg",
    [FENChar.BlackQueen]: "assets/pieces/black queen.svg",
    [FENChar.BlackKing]: "assets/pieces/black king.svg"
}

export type SafeSquares = Map<string, Coords[]>;

export enum MoveType {
    Capture,
    Castling,
    Promotion,
    Check,
    CheckMate,
    BasicMove
}

export type LastMove = {
    piece: Piece;
    prevX: number;
    prevY: number;
    currX: number;
    currY: number;
    moveType: Set<MoveType>;
}

type KingChecked = {
    isInCheck: true;
    x: number;
    y: number;
}

type KingNotChecked = {
    isInCheck: false;
}

export type CheckState = KingChecked | KingNotChecked;

export type MoveList = ([string, string?])[];

export type GameHistory = {
    lastMove: LastMove | undefined;
    checkState: CheckState;
    board: (FENChar | null)[][];
    boardAsFEN: string;
}[];

export class CastleState{
    blackKingSide: boolean = true;
    blackQueenSide: boolean = true;
    whiteKingSide: boolean = true;
    whiteQueenSide: boolean = true;
}

export interface TaggedObject {
    tags: string[];
}

export class Study implements TaggedObject {
    id: string | null = null;
    title: string | null = null;
    description: string | null = null;
    perspective: Color | null = null;
    position: Position | null = null;
    summaryFEN:string | null = null;
    positionId: string | null = null;
    isDirty: boolean = true;
    lastStudied: Date | null = null;
    score: number | null = null;
    tags: string[] = [];
    focusTags: string[] = [];
    owner: User | null = null;
    books: Book[] | null = [];

    public static toStudy(data: any): Study{
        let study = new Study();
        study.id = data.id;
        study.title = data.title;
        study.description = data.description;
        study.perspective = data.perspective;
        study.summaryFEN = data.summaryFEN;
        study.isDirty = false;
        study.positionId = data.positionId;
        study.lastStudied = data.lastStudied;
        study.score = data.score;
        study.tags = data.tags;
        study.focusTags = data.focusTags;
        study.owner = data.owner;

        study.books = data.books;
    
        if(data.position){
          study.position = Position.toPosition(data.position);
        }
        return study;
      }  
}

export class LivePosition {
    isActive: boolean = true;
}

export class ClubInvite {
    toUsername: string | null = null;
    fromUsername: string | null = null;
    clubId: string | null = null;
    clubName: string | null = null;
    message: string | null = null;
    clubPic: string | null = null;
    public static toClubInvite(data: any){
        let invite = new ClubInvite();
        invite.toUsername = data.toUsername;
        invite.fromUsername = data.fromUsername;
        invite.clubId = data.clubId;
        invite.clubName = data.clubName;
        invite.message = data.message;
        invite.clubPic = data.clubPic;

        return invite;
    }
}


export class Club {
    id: string | null = null;;
    name: string | null = null;;
    description: string | null = null;;
    members: User[] = [];
    owner: User | null = null;
    studies: Study[] = [];
    picUrl: string | null = null;
    
    public static toClub(data: any){
        let club = new Club();
        club.id = data.id;
        club.name = data.name;
        club.description = data.description;
        if(data.members){
            club.members = data.members.map((m: User) => User.toUser(m));
        }
        if(data.owner){
            club.owner = User.toUser(data.owner);
        }
        if(data.studies){
            club.studies = data.studies.map((s: Study) => Study.toStudy(s));
        }
        club.picUrl = data.picUrl;

        return club;
    }
}

export class User {
    id: string | null  = null;
    username: string | null = null;
    firstName: string | null = null;
    lastName: string | null = null;
    studies: Study[] = [];
    clubs: Club[] = []
    picUrl: string | null = null;

    public static toUser(data: any){
        let user = new User();
        user.id = data.id;
        user.username = data.username;
        user.firstName = data.firstName;
        user.lastName = data.lastName;
        if(data.studies){
            user.studies = data.studies.map((s: Study) => Study.toStudy(s));
        }
        if(data.clubs){
            user.clubs = data.clubs.map((c: Club) => Club.toClub(c));
        }
        user.picUrl = data.picUrl;
        return user;
    }
}

export class Position implements TaggedObject {
    id: string | null = null;
    title: string | null = null;
    tags: string[] = [];
    description: string | null = null;
    move: Move | null = null;
    positions: Position[] = [];
    parentId: string | null = null;
    isDirty: boolean = true;
    weight: number = 1;
    plans: string = '';
    liveNotes: string[] = [];
    lastStudied: Date | null = null;
    mistakes: number | null = null;
    isKeyPosition: boolean = false;
    isActive: boolean = true;
    liveData: LivePosition = new LivePosition();
    link: string = '';

    public static toPosition(data: any): Position {
        let position = new Position();
        if(!data){
            position.title = "!!ERROR"
            return position;
        }
        position.id = data.id;
        position.title = data.title;
        position.tags = data.tags;
        position.description = data.description;
        position.isDirty = false;
        position.plans = data.plans;
        position.lastStudied = data.lastStudied;
        position.mistakes = data.mistakes;
        position.isKeyPosition = data.isKeyPosition;
        position.tags = data.tags;
        position.isActive = data.isActive;
        position.link = data.link;
        if(data.move)
            position.move = Move.toMove(data.move);
        if(data.positions){
            position.positions = data.positions.map((c: Position) => this.toPosition(c));

        }else{
            position.positions = [];
        }
        return position;
    }

    public addNote(n: string){
        this.liveNotes.push(n);
    }
}

export interface Titled {
    title: string;
    isDirty: boolean;
}

export class Book implements Titled {
    id: string = crypto.randomUUID();
    isDirty: boolean = false;
    studyId: string;
    chapters: Chapter[] = [];
    order: number = 0;
    title: string = "";

    constructor(studyId: string){
        this.studyId = studyId;
    }

    public static toBook(data: any): Book {
        let book = new Book(data.studyId);
        book.id = data.id;
        book.isDirty = data.isDirty;
        book.chapters = data.chapters.map((c: Chapter) => Chapter.toChapter(c));
        book.title = data.title;
        book.order = data.order;
        return book;
    }
}

export class Chapter implements Titled {
    id: string = crypto.randomUUID();
    isDirty: boolean = false;
    bookId: string;
    title: string = "";
    order: number = 0;
    pages: Page[] = [];

    constructor(bookId: string){
        this.bookId = bookId;
    }

    public static toChapter(data: any): Chapter{
        let chapter = new Chapter(data.bookId);
        chapter.id = data.id;
        chapter.isDirty = data.isDirty;
        chapter.title = data.title;
        chapter.pages = data.pages.map((p: Page) => Page.toPage(p));
        chapter.order = data.order;
        return chapter;
    }
}

export class Page implements Titled {
    id: string = crypto.randomUUID();
    isDirty: boolean = false;
    chapterId: string;
    title: string = "";
    order: number = 0;
    fen: string = FENConverter.initalPosition;
    text: string = "";
    fastForward: boolean = false;
    hide: boolean = false;
    plans: string = "";
    from: string = "";
    to: string = "";
    whitePerspective: boolean = true;

    constructor(chapterId: string){
        this.chapterId = chapterId;
    }

    public static toPage(data: any): Page {
        let page = new Page(data.chapterId);
        page.id = data.id;
        page.isDirty = data.isDirty;
        page.fen = data.fen;
        page.title = data.title;
        page.text = data.text;
        page.fastForward = data.fastForward;
        page.plans = data.plans;
        page.order = data.order;
        page.hide = data.hide;
        page.from = data.from;
        page.to = data.to;
        page.whitePerspective = data.whitePerspective;

        return page;
    }
}


export class Queue<T> {
    private items: T[] = [];
  
    enqueue(item: T): void {
      this.items.push(item);
    }
  
    dequeue(): T | undefined {
      return this.items.shift();
    }
  
    peek(): T | undefined {
      return this.items[0];
    }
  
    isEmpty(): boolean {
      return this.items.length === 0;
    }
  
    size(): number {
      return this.items.length;
    }
  }

export class Move {
    fen: string | null = null;
    name: string | null = null;
    from: string  | null = null;
    to: string | null = null;

    public copy(): Move {
        let m = new Move();
        m.name = this.name;
        m.fen = this.fen;
        return m;
    }

    public static toMove(data: any): Move {
        let move = new Move();
        move.fen = data.fen;
        move.name = data.name;
        move.from = data.from;
        move.to = data.to;
        return move;
    }
}

export interface ExploreNode {
    white: number;
    black: number;
    draws: number;
    uci: string;
    san: string;
    percent: number;
    opening: {
        name: string;
    }
    moves: ExploreNode[];
}

export interface Evaluation {
    fen: string;
    knodes: number;
    depth: number;
    pvs: PV[];
}
export interface PV{
    moves: string;
    moveNames: string;
    cp: 42;
}

export interface MoveData {
    studyId: string | null;
    studyTitle: string | null;
    move: Move | null;
    source: string | null;
    direction: string | null;
    player: Color | null;
    extra: any;
    position?: Position;
}