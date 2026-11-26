namespace KStore.Api.DTOs;

public record RegisterDto(string Username, string Password);
public record LoginDto(string Username, string Password);
public record AuthResponse(string Token, string Username, bool IsAdmin);
public record CartAddDto(int ProductId, int Quantity);
public record CartUpdateDto(int Quantity);
public record CheckoutDto(string PaymentMethod); // "Cash" | "Card"
public record StatusUpdateDto(string Status);
public record CreateUserDto(string Username, string Password, bool IsAdmin);