export interface Customer{
    id?:string;
    _id?:string;
    name:string;
    googleId?:string;
    age?:number;
    gender?:string;
    email:string;
    dateofbirth?:string;
    profilepicture?:string;
    // added for Task 1 (community)
    credential?:string;   // Google login proof sent to the server
    token?:string;        // login token the server sends back
    isVerified?:boolean;
    role?:string;
}
