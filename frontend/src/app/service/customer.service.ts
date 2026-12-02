import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Customer } from '../model/customer.model';
import { url } from '../config';
@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private apiurl:string=url + 'customer/'
  constructor(private http:HttpClient) { }

  // `credential` (Task 1) is Google's login proof; the server checks it and returns a token.
  addcustomermongo(user:any, credential?:string):Observable<Customer>{
    const customer:Customer={
      name:user.name,
      email:user.email,
      googleId:user.id,
      profilepicture:user.picture,
      credential:credential
    }
    return this.http.post<Customer>(this.apiurl,customer  )
}
}
