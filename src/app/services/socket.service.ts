import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SocketService {

  public socket!: Socket;
  userId: any;

  constructor() {
    this.userId = localStorage.getItem('nariId');
  }

  connect() {
    const authToken = localStorage.getItem(`nariToken`);


    this.socket = io(environment.socketUrl, {
      extraHeaders: {
        Authorization: `Bearer ${authToken}`
      }
    });

    this.socket.emit("join_user", { userId: this.userId });
    this.socket.emit("chat_list", { userId: this.userId });

    this.socket.on('connect', () => {
      console.log('✅ Socket connected:', this.socket.id);
    });

    // this.socket.on('disconnect', () => {
    //   console.warn('❌ Socket disconnected');
    // });
  }


  sendMessage(data: any): Promise<any> {
    return new Promise((resolve, reject) => {
      this.socket.emit('send_message', {
        data: {
          ...data
        }
      }, (response: any) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(response.error);
        }
      });
    });
  };

  chat_list(): Observable<any> {
    return new Observable((observer) => {
      this.socket.off("chat_list_response");

      this.socket.on("chat_list_response", (data) => {
        // console.log("📥 Received chat_list:", data);
        observer.next(data);
      });
    });
  }








  chat_history(chatId: any): Observable<any> {
    return new Observable((observer) => {
      this.socket.off("chat_history");

      this.socket.on("chat_history", (data) => {
        console.log("📥 HISTORY RESPONSE:", data);
        observer.next(data);
      });

      this.socket?.emit("chat_messages", { "chat_id": chatId });
    });
  }


  receiveMessage(): Observable<any> {
    return new Observable((observer) => {
      this.socket.off("receive_message");

      this.socket.on("receive_message", (data) => {
        console.log("📥 HISTORY RESPONSE:", data);
        observer.next(data);
      });
    });
  }


  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  reconnect() {
    if (this.socket) {
      this.socket.connect();
    }
  }


}
